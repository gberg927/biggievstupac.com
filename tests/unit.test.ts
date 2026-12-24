import { spawnSync } from 'node:child_process'
import { expect, test } from 'vitest'

import { vi } from 'vitest'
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

import { summarize } from '../src/summary'

test('the exact counts decide a lead even when percentages round to a tie', () => {
  const result = summarize({ tupac: 5000, biggie: 5001 })
  expect((result.share * 100).toFixed(1)).toBe('50.0')
  expect(result.headline).toBe('Biggie leads by 1')
  expect(summarize({ tupac: 0, biggie: 1 }).share).toBe(0)
  expect(summarize({ tupac: 49, biggie: 50 }).early).toBe(true)
  expect(summarize({ tupac: 50, biggie: 50 })).toMatchObject({ early: false, headline: 'Dead even' })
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
