import { createRemoteJWKSet, jwtVerify } from 'jose'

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
