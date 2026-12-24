import { GET as html } from '../src/app/admin/route'
import { GET as api } from '../src/app/api/admin/route'
import { POST as collect } from '../src/app/api/engagement/route'
import { exportJWK, generateKeyPair, SignJWT } from 'jose'
import { POST as prepare } from '../src/app/api/vote/session/route'
import { GET, POST } from '../src/app/api/vote/route'
import { allowAttempt } from '../src/postgres/poll'
import { localPostgres } from '../scripts/postgres/local'
import { afterAll, beforeAll, beforeEach, expect, test, vi } from 'vitest'
import { connect, database, recordVote } from '../src/postgres/db'
import { geography, history, tally, votes } from '../src/postgres/schema'
import { run } from '../scripts/postgres/operations'
import { regions } from '../src/stats'

let container: Awaited<ReturnType<typeof localPostgres>>
let db: ReturnType<typeof connect>

beforeAll(async () => {
  container = await localPostgres()
  db = connect(container.url)
  await run(db, 'migrate')
  await run(db, 'migrate')
}, 120000)

afterAll(async () => {
  try {
    if (container) {
      vi.stubEnv("DATABASE_URL", container.url)
      await database().$client.end()
      vi.unstubAllEnvs()
    }
    await db?.$client.end({timeout: 2})
  } finally {
    container?.stop()
  }
}, 15000)

beforeEach(async () => {
  await db.$client`TRUNCATE votes, vote_limits, engagement`
  await run(db, 'rebuild')
})

async function snapshot() {
  return {
    tally: await db.select().from(tally).orderBy(tally.artist),
    geography: await db.select().from(geography).orderBy(geography.location),
    history: await db.select().from(history).orderBy(history.hour),
  }
}

const sample = {
  voterId:'same', artist:'tupac', createdAt:new Date('2026-01-01T00:00:00Z'),
  country:'US', region:'CA',
} as const

test('conflicting submissions and retries return the one stored artist', async () => {
  const attempts = Array.from({length:16}, (_, i) => recordVote(db, {
    ...sample, id:String(i), artist: i % 2 ? 'biggie' : 'tupac',
  }))
  const results = await Promise.all(attempts)
  const rows = await db.select().from(votes)
  expect(rows).toHaveLength(1)
  expect(results).toEqual(Array(16).fill(rows[0].artist))
  const counts = await snapshot()
  expect(counts.tally.map(row => row.count).sort()).toEqual([0, 1])
  expect(counts.tally.find(row => row.artist === rows[0].artist)?.count).toBe(1)
  expect(counts.geography.map(row => row.location)).toEqual(['US', 'US-CA'])
  for (const row of [...counts.geography, ...counts.history]) expect(row.tupac + row.biggie).toBe(1)
  expect(counts.history).toHaveLength(1)
})

test('rollback removes the vote and every counter increment', async () => {
  const empty = await snapshot()
  expect(empty.tally.map(row => row.count)).toEqual([0,0])
  await expect(db.transaction(async tx => {
    await tx.insert(votes).values({...sample, id:'abort'})
    expect(await tx.select().from(history)).toHaveLength(1)
    throw Error('abort vote')
  })).rejects.toThrow('abort vote')
  expect(await db.select().from(votes)).toEqual([])
  expect(await snapshot()).toEqual(empty)
})

test('UTC hour boundary, late arrivals and missing geography', async () => {
  const epoch = sample.createdAt.getTime()/1000
  for (const offset of [1800, -0.001, 0]) {
    await recordVote(db, { id:String(offset), voterId:String(offset), artist:'biggie',
      createdAt:new Date((epoch + offset)*1000) })
  }
  const counts = await snapshot()
  expect(counts.history).toEqual([
    {hour:epoch/3600-1, firstVote:epoch-1, tupac:0, biggie:1},
    {hour:epoch/3600, firstVote:epoch, tupac:0, biggie:2},
  ])
  expect(regions(counts.geography).unknown).toBe(3)
  await run(db, 'rebuild')
  expect(await snapshot()).toEqual(counts)
})

test('fixtures are repeatable and repair drops stale counter rows', async () => {
  await run(db, 'fixtures')
  await run(db, 'fixtures')
  const before = await snapshot()
  const original = await db.select().from(votes).orderBy(votes.id)
  expect(original).toHaveLength(65)
  expect(before.tally).toContainEqual({artist:'tupac',count:27})
  const {groups,unknown} = regions(before.geography)
  expect(unknown).toBe(6)
  expect(groups).toContainEqual({location:'CA',total:9})
  expect(groups).toContainEqual({location:'FR',total:10,split:{tupac:3,biggie:7}})
  await db.$client`UPDATE tally SET count=999`
  await db.$client`INSERT INTO geography(location) VALUES ('stale')`
  await db.$client`DELETE FROM history`
  await run(db, 'rebuild')
  expect(await snapshot()).toEqual(before)
  expect(await db.select().from(votes).orderBy(votes.id)).toEqual(original)
})

test('a failed rebuild preserves the last committed counters', async () => {
  await recordVote(db, {...sample, id:'original'})
  const before = await snapshot()
  await db.$client`ALTER TABLE history ADD CONSTRAINT fail_repair CHECK (false) NOT VALID`
  try {
    await expect(run(db, 'rebuild')).rejects.toMatchObject({code:'23514'})
    expect(await snapshot()).toEqual(before)
  } finally {
    await db.$client`ALTER TABLE history DROP CONSTRAINT fail_repair`
  }
})

test('two independent pools share a 30-attempt budget per network window', async () => {
  const second = connect(container.url)
  const minute = Math.floor(Date.now() / 60000)
  try {
    const attempts = await Promise.all(Array.from({length:40}, (_,i) =>
      allowAttempt(i % 2 ? db : second, 'same-window', minute)))
    expect(attempts.filter(Boolean)).toHaveLength(30)
    expect(await allowAttempt(db, 'other-window', minute)).toBe(true)
    await db.$client`UPDATE vote_limits SET "window" = now() - interval '3 minutes'`
    expect(await allowAttempt(db, 'new-window', minute)).toBe(true)
    const rows = await db.$client`SELECT key FROM vote_limits`
    expect(rows.map(row => row.key)).toEqual(['new-window'])
  } finally {
    await second.$client.end()
  }
})

test('hosted voting requires trusted ingress, valid challenge and a signed session', async () => {
  const origin = 'https://poll.example'
  const url = origin + '/api/vote'
  const headers = new Headers({
    host:'poll.example', origin, 'x-forwarded-proto':'https', 'content-type':'application/json',
    'x-forwarded-for':'192.0.2.3', 'cf-connecting-ip':'192.0.2.4',
    'x-vercel-ip-country':'US', 'x-vercel-ip-country-region':'CA',
  })
  const post = () => POST(new Request(url, {method:'POST', headers,
    body:JSON.stringify({artist:'biggie', token:'test', country:'FR'})}))
  const challenge = vi.spyOn(globalThis, 'fetch').mockRejectedValue(Error('Unexpected network call'))
  const clock = vi.spyOn(Date, 'now').mockReturnValue(Date.now())
  vi.stubEnv('POLL_ORIGIN', origin)
  vi.stubEnv('DATABASE_URL', container.url)
  vi.stubEnv('VERCEL', '1')
  vi.stubEnv('COOKIE_SECRET', 'test')
  vi.stubEnv('TURNSTILE_SECRET', 'test')
  vi.stubEnv('TURNSTILE_SITE_KEY', 'site')
  vi.stubEnv('ENABLE_ENGAGEMENT','yes')
  try {
    const session = await GET(new Request(url,{headers}))
    expect(session.headers.has('set-cookie')).toBe(false)
    const started = await prepare(new Request(url+'/session',{method:'POST',headers}))
    const cookie = started.headers.get('set-cookie')!
    expect(cookie).toContain('Secure')
    expect(await session.json()).toMatchObject({siteKey:'site',artist:null})
    headers.set('cookie',cookie.split(';')[0])
    expect((await post()).status).toBe(403)
    headers.set('x-vercel-forwarded-for','192.0.2.1, 192.0.2.2')
    expect((await post()).status).toBe(403)
    expect(challenge).not.toHaveBeenCalled()
    headers.set('x-vercel-forwarded-for','192.0.2.1')
    challenge.mockResolvedValueOnce(Response.json({success:true, hostname:'other.example', action:'vote'}))
    expect((await post()).status).toBe(403)
    expect(await db.select().from(votes)).toEqual([])
    challenge.mockResolvedValueOnce(Response.json({success:true, hostname:'poll.example', action:'vote'}))
    expect(await (await post()).json()).toEqual({artist:'biggie'})
    expect(await db.select().from(votes)).toMatchObject([{country:'US',region:'CA'}])
    expect(await (await GET(new Request(url,{headers}))).json()).toMatchObject({artist:'biggie'})
    const [budget] = await db.$client`SELECT key, attempts FROM vote_limits`
    expect(budget.key).not.toContain('192.0.2.1')
    expect(Number(budget.attempts)).toBe(2)
    await db.$client`UPDATE vote_limits SET attempts = 30`
    expect((await post()).status).toBe(429)
    expect(challenge).toHaveBeenCalledTimes(2)
    const signals = await db.$client`SELECT event FROM engagement ORDER BY event`
    expect(signals.map(row => row.event)).toEqual(['challenge_failed','limited'])
    headers.set('host','other.example')
    expect((await post()).status).toBe(503)
  } finally {
    clock.mockRestore()
    challenge.mockRestore()
    vi.unstubAllEnvs()
  }
})

test('production owner alone can read the aggregate dashboard and JSON', async () => {
  const {publicKey, privateKey} = await generateKeyPair('RS256')
  const jwk = {...await exportJWK(publicKey), kid:'admin', alg:'RS256'}
  const token = (email:string) => new SignJWT({email}).setSubject('owner')
    .setProtectedHeader({alg:'RS256',kid:'admin'}).setIssuer('https://owner-test.cloudflareaccess.com')
    .setAudience('owner-report').setExpirationTime('5m').sign(privateKey)
  const mock = vi.spyOn(globalThis,'fetch').mockImplementation(async () => Response.json({keys:[jwk]}))
  const host = 'owner.example'
  const config = {VERCEL:'1', VERCEL_ENV:'production', ADMIN_ORIGIN:'https://' + host,
    ACCESS_TEAM:'owner-test', ACCESS_AUD:'owner-report', OWNER_EMAIL:'owner@example.test',
    DATABASE_URL:container.url, ENABLE_ENGAGEMENT:'yes'}
  for (const [key,value] of Object.entries(config)) vi.stubEnv(key,value)
  try {
    const signed = await token(config.OWNER_EMAIL)
    const wrong = await token('someone@example.test')
    await run(db,'fixtures')
    await db.$client`INSERT INTO engagement VALUES (now(),'ballot',7)`
    for (const handler of [html, api]) {
      const read = (jwt:string, domain=host) => handler(new Request('https://' + domain +
        (handler === html ? '/admin' : '/api/admin'), {headers:{host:domain,'x-forwarded-proto':'https',
        'cf-access-jwt-assertion':jwt}}))
      expect((await read(wrong)).status).toBe(403)
      expect((await read(signed,'alternate.example')).status).toBe(403)
      vi.stubEnv('VERCEL_ENV','preview')
      expect((await read(signed)).status).toBe(403)
      vi.stubEnv('VERCEL_ENV','production')
      const result = await read(signed)
      expect(result.status).toBe(200)
      expect(result.headers.get('cache-control')).toContain('no-store')
      if (handler === html) expect(await result.text()).toContain('Owner · Read only')
      else expect(await result.json()).toMatchObject({total:65,events:{ballot:7}})
    }
    vi.stubEnv('ENABLE_ENGAGEMENT','no')
    const response = await api(new Request(config.ADMIN_ORIGIN+'/api/admin', {headers:{
      host, 'x-forwarded-proto':'https', 'cf-access-jwt-assertion':signed,
    }}))
    expect(await response.json()).toMatchObject({total:65, events:null})
    expect(await db.select().from(votes)).toHaveLength(65)
  } finally {
    mock.mockRestore()
    vi.unstubAllEnvs()
  }
})

test('engagement requires opt-in and accepts only anonymous fixed codes', async () => {
  const origin = 'http://127.0.0.1:3000'
  const send = (body:string, extra:Record<string,string>={}) => collect(new Request(origin+'/api/engagement',{
    method:'POST', body, headers:{origin,host:'127.0.0.1:3000','content-type':'text/plain',
      'content-length':String(body.length),...extra},
  }))
  vi.stubEnv('DATABASE_URL',container.url)
  vi.stubEnv('VERCEL','')
  vi.stubEnv('LOCAL_PREVIEW','yes')
  vi.stubEnv('COOKIE_SECRET','test')
  vi.stubEnv('POLL_ORIGIN',origin)
  vi.stubEnv('ENABLE_ENGAGEMENT','no')
  try {
    expect((await send('ballot')).status).toBe(404)
    vi.stubEnv('ENABLE_ENGAGEMENT','yes')
    for (const key of ['cookie','referer','origin']) {
      expect((await send('ballot',{[key]:'bad'})).status).toBe(403)
    }
    expect((await send('repeat')).status).toBe(400)
    expect((await send('ballot')).status).toBe(204)
    expect((await send('ballot')).status).toBe(204)
    const [row] = await db.$client`SELECT sum(hits) AS hits FROM engagement WHERE event='ballot'`
    expect(Number(row.hits)).toBe(2)
  } finally {
    vi.unstubAllEnvs()
  }
})
