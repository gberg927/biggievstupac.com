import { spawnSync } from 'node:child_process'
import { expect, test } from 'vitest'

test.each([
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
import worker, { metadata, verify } from '../src/worker'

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
