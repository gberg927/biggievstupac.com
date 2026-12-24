import { expect, test, vi } from 'vitest'
import { exportJWK, generateKeyPair, SignJWT } from 'jose'
import { owner } from '../src/admin'
import { dashboard, rate } from '../src/dashboard'
import { site } from '../src/share'

test('owner requires a valid signed Access identity', async () => {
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
  try {
    const env = { ACCESS_TEAM: 'polltest', ACCESS_AUD: 'admin', OWNER_EMAIL: 'owner@example.test' }
    const check = (jwt: string) => owner(new Request(site + '/admin', {
      headers: { 'Cf-Access-Jwt-Assertion': jwt },
    }), env)
    expect(await check(await token())).toBe(true)
    for (const invalid of ['', 'invalid', await token('other@example.test'), await token(undefined,'another'),
      await token(undefined,undefined,'-5m'), await token(undefined,undefined,'5m','https://other.test')]) {
      expect(await check(invalid)).toBe(false)
    }
  } finally { mock.mockRestore() }
})

test('dashboard escapes referral labels and handles inconsistent counts', () => {
  const html = dashboard({ total: 1, recent: 1, hour: 1, countries: [], events: null,
    sources: [{ label: '<script>bad</script>', total: 1 }], generated: new Date().toISOString() })
  expect(html).toContain('&lt;script&gt;')
  expect(rate(0,0)).toBe('—')
  expect(rate(3,2)).toBe('Check counts')
  expect(rate(3,4)).toBe('75.0%')
})
