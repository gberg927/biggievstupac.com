import { isIP } from 'node:net'
import { encode, identity, sign } from '../../voter'

export function reply(data: unknown, status = 200, cookie?: string) {
  const headers = new Headers({ 'Cache-Control': 'private, no-store' })
  if (cookie) headers.set('Set-Cookie', cookie)
  return Response.json(data, { status, headers })
}

export function endpoint(handler: (request: Request) => Promise<Response>) {
  return async (request: Request) => {
    try {
      return await handler(request)
    } catch {
      // Never return connection strings, voter IDs or challenge errors.
      return reply({}, 503)
    }
  }
}

export function ingress(headers: Headers) {
  const ip = headers.get('x-vercel-forwarded-for')
  if (!ip || !isIP(ip)) return
  const country = headers.get('x-vercel-ip-country') ?? undefined
  const region = headers.get('x-vercel-ip-country-region')
  const regionCode = region && /^[A-Z0-9]{1,3}$/.test(region) ? region : undefined
  return { ip, country, regionCode }
}

export async function session(request: Request) {
  const { POLL_ORIGIN, COOKIE_SECRET, TURNSTILE_SITE_KEY, TURNSTILE_SECRET } = process.env
  if (!POLL_ORIGIN || !COOKIE_SECRET) return
  const origin = new URL(POLL_ORIGIN)
  if (POLL_ORIGIN !== origin.origin || request.headers.get('host') !== origin.host) return
  const local = process.env.LOCAL_PREVIEW === 'yes' && !process.env.VERCEL && !!process.env.DATABASE_URL &&
    origin.hostname === '127.0.0.1' && new URL(process.env.DATABASE_URL).hostname === '127.0.0.1'
  if (!local && (process.env.VERCEL !== '1' || origin.protocol !== 'https:' ||
      request.headers.get('x-forwarded-proto') !== 'https' || !TURNSTILE_SITE_KEY || !TURNSTILE_SECRET)) return
  const key = await crypto.subtle.importKey('raw', encode(COOKIE_SECRET),
    { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify'])
  const id = await identity(key, request.headers.get('cookie') || '')
  return { id, key, local, origin, siteKey: local ? null : TURNSTILE_SITE_KEY, secret: TURNSTILE_SECRET ?? '' }
}

export async function voterCookie(key: CryptoKey, local: boolean) {
  const id = crypto.randomUUID()
  return 'voter=' + id + '.' + await sign(key, id) +
    '; HttpOnly; SameSite=Lax; Path=/; Max-Age=31536000' + (local ? '' : '; Secure')
}
