import { admin, type AdminEnv } from './admin'
import { collect, record } from './reporting'
import { regions, series } from './stats'
import { eq } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/d1'
import { votes, tally, geography, history } from './schema'

interface Env extends AdminEnv {
  DB: D1Database
  VOTE_LIMIT: RateLimit
  COOKIE_SECRET: string
  TURNSTILE_SECRET: string
  TURNSTILE_SITE_KEY: string
  LOCAL_PREVIEW?: string
}

const encode = (s: string) => new TextEncoder().encode(s)
async function sign(key: CryptoKey, value: string) {
  const signature = await crypto.subtle.sign('HMAC', key, encode(value))
  return btoa(String.fromCharCode(...new Uint8Array(signature)))
}

export async function identity(key: CryptoKey, cookie: string) {
  const match = cookie.match(/(?:^|;\s*)voter=([0-9a-f-]{36})\.([A-Za-z0-9+/]{43}=)(?:;|$)/)
  if (!match) return
  const bytes = Uint8Array.from(atob(match[2]), c => c.charCodeAt(0))
  if (await crypto.subtle.verify('HMAC', key, bytes, encode(match[1]))) return match[1]
}

export function metadata(cf: {country?: string; regionCode?: string}, ua: string, source: unknown) {
  let referral = null
  if (typeof source === 'string' && /^https?:\/\//i.test(source)) {
    if (URL.canParse(source)) referral = new URL(source).hostname || null
  }
  const country = cf.country && /^[A-Z]{2}$/.test(cf.country) && cf.country !== 'XX' ? cf.country : null
  return {
    country, region: country && cf.regionCode || null, referral,
    device: !ua ? null : /ipad|tablet/i.test(ua) ? 'tablet' : /mobile|android/i.test(ua) ? 'mobile' : 'desktop',
  }
}

export async function verify(token: unknown, secret: string, hostname: string) {
  if (!secret || typeof token !== 'string' || !token || token.length > 2048) return false
  const result = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST', body: new URLSearchParams({ secret, response: token }),
    signal: AbortSignal.timeout(8000),
  })
  if (!result.ok) return false
  const check = await result.json() as { success: boolean; hostname: string; action: string }
  return check.success === true && check.hostname === hostname && check.action === 'vote'
}

export default {
  async fetch(request: Request, env: Env) {
    const route = new URL(request.url).pathname
    if (route === '/admin' || route === '/admin/' || route === '/api/admin') return admin(request, env)
    if (route === '/api/engagement') return collect(request, env)
    const db = drizzle(env.DB)
    const { pathname, hostname, origin, protocol } = new URL(request.url)
    const headers = new Headers({ 'Cache-Control': 'private, no-store' })
    const reply = (data: unknown, status = 200) => Response.json(data, { status, headers })
    if (pathname === '/api/health') {
      await db.select({ id: votes.id }).from(votes).limit(1)
      return reply({ ok: true })
    }
    const counts = async () => {
      const rows = await db.select().from(tally)
      const count = (artist: string) => rows.find(row => row.artist === artist)?.count ?? 0
      return { tupac: count('tupac'), biggie: count('biggie') }
    }
    if (pathname === '/api/total') {
      const { tupac, biggie } = await counts()
      return reply({ total: tupac + biggie })
    }
    if (pathname !== '/api/vote' && pathname !== '/api/results' && pathname !== '/api/stats') return reply({}, 404)

    const local = env.LOCAL_PREVIEW === 'yes' && ['localhost', '127.0.0.1'].includes(hostname)
    const secret = local ? 'local-preview-only' : env.COOKIE_SECRET
    if (!secret || (!local && (!env.TURNSTILE_SECRET || !env.TURNSTILE_SITE_KEY || protocol !== 'https:'))) {
      return reply({}, 503)
    }
    const key = await crypto.subtle.importKey('raw', encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify'])
    const voterId = await identity(key, request.headers.get('cookie') || '')
    const recorded = async (id: string) => {
      const [row] = await db.select({ artist: votes.artist }).from(votes).where(eq(votes.voterId, id))
      return row?.artist ?? null
    }
    if (pathname === '/api/stats') {
      if (request.method !== 'GET') return reply({}, 405)
      if (!voterId) return reply({}, 403)
      const [voter] = await db.select({ country: votes.country, region: votes.region })
        .from(votes).where(eq(votes.voterId, voterId))
      if (!voter) return reply({}, 403)
      const [areas, hours] = await db.batch([
        db.select().from(geography), db.select().from(history).orderBy(history.hour),
      ])
      const local = voter.country === 'US' && voter.region ? 'US-' + voter.region : voter.country
      return reply({ ...regions(areas), local, series: series(hours, Math.floor(Date.now() / 1000)) })
    }
    if (pathname === '/api/results') {
      if (request.method !== 'GET') return reply({}, 405)
      if (!voterId || !await recorded(voterId)) return reply({}, 403)
      return reply(await counts())
    }
    if (request.method === 'GET') {
      if (!voterId) {
        const id = crypto.randomUUID()
        headers.set('Set-Cookie', 'voter=' + id + '.' + await sign(key, id) +
          '; HttpOnly; SameSite=Lax; Path=/; Max-Age=34560000' + (local ? '' : '; Secure'))
      }
      return reply({ artist: voterId ? await recorded(voterId) : null, metrics: !!env.EVENTS && !!env.EVENT_LIMIT, siteKey: local ? null : env.TURNSTILE_SITE_KEY })
    }
    if (request.method !== 'POST') return reply({}, 405)
    const source = request.headers.get('Origin')
    // Next dev proxies requests to the loopback-only Wrangler API.
    const nextDev = local && origin === 'http://127.0.0.1:8787' && source === 'http://127.0.0.1:3000'
    if (!voterId || (source !== origin && !nextDev)) return reply({}, 403)
    if (request.headers.get('Content-Type')?.split(';')[0] !== 'application/json') return reply({}, 415)
    const ip = request.headers.get('CF-Connecting-IP') || 'unknown'
    const limit = await env.VOTE_LIMIT.limit({ key: await sign(key, 'network:' + ip) })
    if (!limit.success) {
      record(env, 'limited')
      return reply({}, 429)
    }
    const body = await request.json().catch(() => null) as {artist?: string; token?: string; referral?: string} | null
    if (body?.artist !== 'biggie' && body?.artist !== 'tupac') return reply({}, 400)
    const prior = await recorded(voterId)
    if (prior) {
      record(env, 'repeat')
      return reply({ artist: prior })
    }
    if (!(local ? body.token === 'preview' : await verify(body.token, env.TURNSTILE_SECRET, hostname))) {
      record(env, 'challenge_failed')
      return reply({}, 403)
    }
    await db.insert(votes).values({
      id: crypto.randomUUID(), voterId, artist: body.artist, createdAt: new Date(),
      ...metadata((request.cf ?? {}) as IncomingRequestCfProperties, request.headers.get('User-Agent') || '', body.referral),
    }).onConflictDoNothing({ target: votes.voterId })
    return reply({ artist: await recorded(voterId) })
  },
}
