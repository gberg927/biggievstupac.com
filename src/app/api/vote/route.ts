import { metricsEnabled, signal } from '../../../postgres/report'
import { database, recordVote } from '../../../postgres/db'
import { allowAttempt, recorded } from '../../../postgres/poll'
import { metadata, sign, verify } from '../../../voter'
import { endpoint, ingress, reply, session, voterCookie } from '../poll'

export const GET = endpoint(async request => {
  const user = await session(request)
  if (!user) return reply({}, 503)
  const prior = user.id ? await recorded(user.id) : null
  const cookie = user.id ? undefined : await voterCookie(user.key, user.local)
  return reply({ artist: prior?.artist ?? null, siteKey: user.siteKey, metrics: metricsEnabled() }, 200, cookie)
})

export const POST = endpoint(async request => {
  const user = await session(request)
  if (!user) return reply({}, 503)
  const { id, origin, local, key } = user
  if (!id || request.headers.get('origin') !== origin.origin) return reply({}, 403)
  if (request.headers.get('content-type')?.split(';')[0] !== 'application/json') return reply({}, 415)
  const network = local ? { ip: '127.0.0.1', country: undefined } : ingress(request.headers)
  if (!network) return reply({}, 403)
  const minute = Math.floor(Date.now() / 60000)
  const digest = await sign(key, 'network:' + minute + ':' + network.ip)
  if (!await allowAttempt(database(), digest, minute)) {
    await signal('limited')
    return reply({}, 429)
  }

  const body = await request.json().catch(() => null) as { artist?: unknown; token?: unknown; referral?: unknown } | null
  if (body?.artist !== 'tupac' && body?.artist !== 'biggie') return reply({}, 400)
  const prior = await recorded(id)
  if (prior) {
    await signal('repeat')
    return reply({ artist: prior.artist })
  }
  const valid = local ? body.token === 'preview' : await verify(body.token, user.secret, origin.hostname)
  if (!valid) {
    await signal('challenge_failed')
    return reply({}, 403)
  }
  const artist = await recordVote(database(), {
    id: crypto.randomUUID(), voterId: id, artist: body.artist,
    ...metadata(network, request.headers.get('user-agent') || '', body.referral),
  })
  return reply({ artist })
})
