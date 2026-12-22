import preview from "../src/preview"
import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'
import { expect, test, vi } from 'vitest'
import { exportJWK, generateKeyPair, SignJWT } from 'jose'
import { admin } from '../src/admin'
import { collect, engagement, record } from '../src/reporting'
import { rate } from '../src/dashboard'
import { site } from '../src/share'

test('owner reads aggregates only, with signed Access identity on the configured origin', async () => {
  const { publicKey, privateKey } = await generateKeyPair('RS256')
  const jwk = { ...await exportJWK(publicKey), kid: 'test', alg: 'RS256' }
  const issuer = 'https://polltest.cloudflareaccess.com'
  const token = (email = 'owner@example.test', audience = 'admin', expiry = '5m', iss = issuer) =>
    new SignJWT({ email }).setProtectedHeader({ alg: 'RS256', kid: 'test' }).setSubject('123')
      .setAudience(audience).setIssuer(iss).setExpirationTime(expiry).sign(privateKey)
  const mock = vi.spyOn(globalThis, 'fetch').mockImplementation(async url => {
    expect(String(url)).toBe(issuer + '/cdn-cgi/access/certs')
    return Response.json({ keys: [jwk] })
  })
  const sqlite = new DatabaseSync(':memory:')
  try {
    for (const file of ['0000_robust_dracula','0001_yummy_paper_doll','0002_global_tally','0003_statistics','0004_vote_velocity']) {
      sqlite.exec(readFileSync('drizzle/' + file + '.sql','utf8'))
    }
    sqlite.exec(readFileSync('scripts/stats-fixtures.sql','utf8'))
    sqlite.exec("UPDATE votes SET referral='<script>bad</script>'")
    sqlite.exec('PRAGMA query_only=ON')
    const DB = {
      prepare(sql: string) {
        const statement = sqlite.prepare(sql)
        return { run: () => statement.all(), bind: (...args: number[]) => ({run: () => statement.all(...args)}) }
      },
      batch: (queries: {run: () => unknown[]}[]) => queries.map(q => ({ results: q.run() })),
    } as unknown as D1Database
    const env = { DB, ACCESS_TEAM: 'polltest', ACCESS_AUD: 'admin', OWNER_EMAIL: 'owner@example.test' }
    const get = (path: string, jwt: string, method = 'GET', origin = site) =>
      admin(new Request(origin + path, {method, headers: {'Cf-Access-Jwt-Assertion':jwt}}), env)
    const valid = await token()
    for (const path of ['/admin','/api/admin']) {
      for (const invalid of ['', 'invalid', await token('other@example.test'), await token(undefined,'another'),
        await token(undefined,undefined,'-5m'), await token(undefined,undefined,'5m','https://other.test')]) {
        expect((await get(path,invalid)).status).toBe(403)
      }
      expect((await get(path,valid,'GET','https://pr-14.workers.dev')).status).toBe(403)
      expect((await get(path,valid,'POST')).status).toBe(405)
    }
    const previewEnv = {
      ...env, PREVIEW_HOST: 'bvt-pr-1.example.workers.dev',
      ASSETS: { fetch: async () => new Response('private asset') } as unknown as Fetcher,
      COOKIE_SECRET:'test', TURNSTILE_SECRET:'test', TURNSTILE_SITE_KEY:'test',
      VOTE_LIMIT: { limit: async () => ({success:true}) },
    }
    const previewGet = (path: string, jwt: string) => preview.fetch(new Request(
      'https://' + previewEnv.PREVIEW_HOST + path, { headers:{ 'Cf-Access-Jwt-Assertion':jwt } }), previewEnv)
    expect((await previewGet('/assets/site.js','')).status).toBe(403)
    expect((await previewGet('/',await token('other@example.test'))).status).toBe(403)
    expect((await previewGet('/api/total','')).status).toBe(403)
    expect((await previewGet('/admin',valid)).status).toBe(403)
    expect((await previewGet('/api/admin',valid)).status).toBe(403)
    expect(await (await previewGet('/',valid)).text()).toBe('private asset')
    const api = await get('/api/admin',valid)
    expect(api.headers.get('cache-control')).toContain('no-store')
    expect(await api.json()).toMatchObject({ total:65, recent:10, events:null })
    const html = await (await get('/admin',valid)).text()
    expect(html).toContain('Poll report')
    expect(html).toContain('&lt;script&gt;')
    expect(html).not.toMatch(/<form|<script|<button|stats-demo-|owner@example/)
  } finally {
    mock.mockRestore()
    sqlite.close()
  }
})

test('collect only allowed client events, with no request data in the point', async () => {
  const writeDataPoint = vi.fn()
  const env = { EVENTS:{ writeDataPoint }, EVENT_LIMIT:{limit:async () => ({success:true})} }
  const send = (body:string, origin = site) => collect(new Request(site + '/api/engagement', {
    method:'POST', body, headers:{origin,'content-length':String(body.length)},
  }),env)
  expect((await send('ballot','https://other.test')).status).toBe(403)
  expect((await send('limited')).status).toBe(400)
  expect((await send('ballot')).status).toBe(204)
  expect(writeDataPoint.mock.calls).toEqual([[{blobs:['ballot']}]])
  writeDataPoint.mockImplementation(() => { throw Error() })
  expect(() => record(env,'limited')).not.toThrow()
})

test('weighted reporting degrades safely when unavailable', async () => {
  const env = { ANALYTICS_ACCOUNT:'id', ANALYTICS_TOKEN:'fake', EVENTS:{writeDataPoint:vi.fn()} }
  const mock = vi.spyOn(globalThis, 'fetch')
  try {
    mock.mockResolvedValueOnce(Response.json({data:[{event:'ballot',hits:'125'}]}))
    expect(await engagement(env)).toEqual({ballot:125})
    expect(mock.mock.calls[0][1]?.body).toContain('SUM(_sample_interval)')
    mock.mockRejectedValueOnce(Error('offline'))
    expect(await engagement(env)).toBeNull()
    expect(rate(0,0)).toBe('—')
    expect(rate(3,2)).toBe('Check counts')
    expect(rate(3,4)).toBe('75.0%')
  } finally { mock.mockRestore() }
})

import { verifyPreview } from '../scripts/verify-preview'

test('preview verification retries a new route but requires the exact Access login', async () => {
  const host = 'bvt-pr-1.example.workers.dev'
  const location = 'https://team.cloudflareaccess.com/cdn-cgi/access/login/' + host
  const mock = vi.spyOn(globalThis, 'fetch')
  const pause = vi.fn(async () => undefined)
  try {
    mock.mockResolvedValueOnce(new Response(null, { status: 404 }))
    mock.mockImplementation(async () => Response.redirect(location, 302))
    await verifyPreview(host, 'team', pause)
    expect(pause).toHaveBeenCalledTimes(1)
    expect(mock).toHaveBeenCalledTimes(10)
    for (const response of [new Response('public'), new Response(null,{status:403}),
      Response.redirect('https://other.example/',302)]) {
      mock.mockResolvedValueOnce(response)
      await expect(verifyPreview(host, 'team', pause)).rejects.toThrow('Expected an Access login')
    }
    expect(pause).toHaveBeenCalledTimes(1)
  } finally { mock.mockRestore() }
})
