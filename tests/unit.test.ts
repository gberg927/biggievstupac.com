import { spawnSync } from 'node:child_process'
import { expect, test } from 'vitest'

test.each<[NodeJS.ProcessEnv['NODE_ENV'], string, string | undefined]>([
  ['development', 'production', undefined],
  ['production', 'local', undefined],
  ['development', 'preview', '--remote'],
])('fixtures refuse %s %s %s', (NODE_ENV, target, flag) => {
  const targets = flag ? [target!, flag] : [target!]
  const result = spawnSync(process.execPath, ['--import', 'tsx', 'scripts/fixtures.ts', ...targets],
    { env: { ...process.env, NODE_ENV }, encoding: 'utf8' })
  expect(result.status).toBe(1)
  expect(result.stderr).toContain('Refusing unsafe fixture target')
})

import { vi } from 'vitest'
import worker from '../src/worker'
import { metadata, verify } from '../src/voter'

test('no raw referrer path, credentials, query, device string or guessed region', () => {
  expect(metadata({}, 'iPhone Mobile', 'https://user:pass@example.org/page?key=private')).toEqual({
    referral: 'example.org', device: 'mobile', country: null, region: null,
  })
  expect(metadata({ country: 'US', regionCode: 'CA' }, '', 'https://?')).toEqual({
    referral: null, device: null, country: 'US', region: 'CA',
  })
})

test('Turnstile requires a successful vote action on this host', async () => {
  const fetchMock = vi.spyOn(globalThis, 'fetch')
  try {
    for (const [success, hostname, action] of [
      [true,'poll.test','vote'], [false,'poll.test','vote'], [true,'other.test','vote'], [true,'poll.test','other'],
    ]) {
      fetchMock.mockResolvedValueOnce(Response.json({ success, hostname, action }))
      expect(await verify('token', 'secret', 'poll.test')).toBe(success && hostname === 'poll.test' && action === 'vote')
    }
  } finally {
    fetchMock.mockRestore()
  }
})

test('production issues secure cookies and enforces rate limits before writes', async () => {
  const limit = vi.fn(async () => ({ success: false }))
  const env = { DB: {} as D1Database, COOKIE_SECRET: 'test', TURNSTILE_SECRET: 'test',
    TURNSTILE_SITE_KEY: 'test', VOTE_LIMIT: { limit } }
  const url = 'https://poll.test/api/vote'
  const session = await worker.fetch(new Request(url), env)
  const cookie = session.headers.get('set-cookie')!
  expect(cookie).toContain('Secure')
  const headers = { Cookie: cookie.split(';')[0], Origin: 'https://poll.test',
    'Content-Type': 'application/json', 'CF-Connecting-IP': '192.0.2.1' }
  const response = await worker.fetch(new Request(url, { method: 'POST', headers }), env)
  expect(response.status).toBe(429)
  expect(JSON.stringify(limit.mock.calls)).not.toContain('192.0.2.1')
})

import { summarize } from '../src/summary'

test('the exact counts decide a lead even when percentages round to a tie', () => {
  const result = summarize({ tupac: 5000, biggie: 5001 })
  expect((result.share * 100).toFixed(1)).toBe('50.0')
  expect(result.headline).toBe('Biggie leads by 1')
  expect(summarize({ tupac: 0, biggie: 1 }).share).toBe(0)
  expect(summarize({ tupac: 49, biggie: 50 }).early).toBe(true)
  expect(summarize({ tupac: 50, biggie: 50 })).toMatchObject({ early: false, headline: 'Dead even' })
})

import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'

test('migration counts prior votes and rebuild repairs counters without changing votes', () => {
  const db = new DatabaseSync(':memory:')
  try {
    db.exec("CREATE TABLE votes (artist text); INSERT INTO votes VALUES ('biggie')")
    db.exec(readFileSync('drizzle/0002_global_tally.sql', 'utf8'))
    const read = () => db.prepare('SELECT count FROM tally ORDER BY artist').all().map(row => row.count)
    expect(read()).toEqual([1, 0])
    db.exec("INSERT INTO votes VALUES ('tupac'), ('tupac')")
    expect(read()).toEqual([1, 2])
    db.exec('UPDATE tally SET count=900')
    db.exec(readFileSync('scripts/rebuild.sql', 'utf8'))
    expect(read()).toEqual([1, 2])
  } finally {
    db.close()
  }
})

import { regions, series, ranges, type RangeName } from '../src/stats'

test('coasts pool votes, exclude inland states and suppress small groups', () => {
  const { groups, unknown } = regions([
    { location: 'US-CA', tupac: 9, biggie: 0 },
    { location: 'US-OR', tupac: 0, biggie: 1 },
    { location: 'US-FL', tupac: 5, biggie: 5 },
    { location: 'US-NY', tupac: 2, biggie: 0 },
    { location: 'US-TX', tupac: 0, biggie: 30 },
    { location: '?', tupac: 4, biggie: 7 },
  ])
  expect(unknown).toBe(11)
  expect(groups.find(g => g.location === 'US-CA')).not.toHaveProperty('split')
  expect(groups.find(g => g.location === 'West')?.split).toEqual({ tupac: 9, biggie: 1 })
  expect(groups.find(g => g.location === 'East')?.split).toEqual({ tupac: 7, biggie: 5 })
})

test('all ranges include earlier votes and never create pre-vote shares', () => {
  const result = series([
    { hour: 1, firstVote: 3601, tupac: 7, biggie: 2 },
    { hour: 10000, firstVote: 36000001, tupac: 0, biggie: 1 },
  ], 36000003)
  for (const r of Object.keys(ranges) as RangeName[]) {
    expect(result[r][0]).toMatchObject({ tupac: 7, biggie: 2 })
    expect(result[r].at(-1)).toMatchObject({ tupac: 7, biggie: 3 })
    expect(result[r][0].time).toBeGreaterThanOrEqual(3601)
  }
})

test('stats migration, insert triggers and fixture rebuild agree', () => {
  const db = new DatabaseSync(':memory:')
  try {
    db.exec('CREATE TABLE votes (id text, voter_id text, artist text, created_at integer, country text, region text)')
    const sql = (name: string) => readFileSync(name, 'utf8')
    db.exec(sql('scripts/stats-fixtures.sql'))
    db.exec(sql('drizzle/0003_statistics.sql'))
    db.exec("INSERT INTO votes VALUES ('v','v','tupac',12345,'US','OR')")
    const read = () => ['geography','history'].map(table => db.prepare('SELECT * FROM ' + table + ' ORDER BY 1').all())
    const before = read()
    expect(before[0]).toContainEqual({ location: 'US-OR', tupac: 1, biggie: 0 })
    db.exec('DELETE FROM history; DELETE FROM geography')
    db.exec(sql('scripts/rebuild-stats.sql'))
    expect(read()).toEqual(before)
  } finally { db.close() }
})

test.each([
  'postgres://example.invalid/poll_local',
  'postgres://127.0.0.1/production',
  'postgres://127.0.0.1/poll_local?host=example.invalid',
  'postgres://127.0.0.1/poll_local',
])('Postgres fixtures refuse unsafe target %s', url => {
  const result = spawnSync(process.execPath, ['--import', 'tsx', 'scripts/postgres/cli.ts', 'fixtures'], {
    env: { ...process.env, DATABASE_URL_UNPOOLED: url,
      NODE_ENV: url === 'postgres://127.0.0.1/poll_local' ? 'production' : 'test' },
    encoding: 'utf8',
  })
  expect(result.status).toBe(1)
  expect(result.stderr).toContain('Refusing unsafe fixture target')
})
