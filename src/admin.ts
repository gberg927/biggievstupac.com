import { createRemoteJWKSet, jwtVerify } from 'jose'
import { report, type Reporting } from './reporting'
import { dashboard } from './dashboard'
import { site } from './share'

interface Access {
  ACCESS_TEAM?: string
  ACCESS_AUD?: string
  OWNER_EMAIL?: string
}

const issuers = new Map<string, ReturnType<typeof createRemoteJWKSet>>()

export async function owner(request: Request, env: Access) {
  const token = request.headers.get('Cf-Access-Jwt-Assertion')
  const { ACCESS_TEAM: team, ACCESS_AUD: audience, OWNER_EMAIL: owner } = env
  if (!token || !team || !audience || !owner || !/^[a-z0-9-]+$/.test(team)) return false
  const issuer = 'https://' + team + '.cloudflareaccess.com'
  try {
    const keys = issuers.get(issuer) ?? createRemoteJWKSet(new URL(issuer + '/cdn-cgi/access/certs'))
    issuers.set(issuer, keys)
    const { payload } = await jwtVerify(token, keys, {
      issuer, audience, algorithms: ['RS256'], requiredClaims: ['exp', 'email', 'sub'],
    })
    return typeof payload.email === 'string' && payload.email.toLowerCase() === owner.toLowerCase()
  } catch {
    return false
  }
}

export type AdminEnv = Access & Reporting & { DB: D1Database }

export async function admin(request: Request, env: AdminEnv) {
  const url = new URL(request.url)
  const headers = new Headers({
    'Cache-Control': 'private, no-store',
    'X-Robots-Tag': 'noindex, nofollow',
    'Referrer-Policy': 'no-referrer',
    'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
  })
  if (url.origin !== site || !await owner(request, env)) return new Response(null, { status: 403, headers })
  if (request.method !== 'GET') return new Response(null, { status: 405, headers })
  try {
    const data = await report(env)
    if (url.pathname === '/api/admin') return Response.json(data, { headers })
    headers.set('Content-Type', 'text/html; charset=utf-8')
    return new Response(dashboard(data), { headers })
  } catch {
    return new Response('Report unavailable. Check the database binding and migrations.', { status: 503, headers })
  }
}
