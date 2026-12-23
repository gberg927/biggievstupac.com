import { clientEvents, type ClientEvent } from '../../../events'
import { database } from '../../../postgres/db'
import { allowAttempt } from '../../../postgres/poll'
import { increment, metricsEnabled } from '../../../postgres/report'
import { sign } from '../../../voter'
import { endpoint, ingress, session } from '../poll'

export const POST = endpoint(async request => {
  const respond = (status: number) => new Response(null, {status, headers:{'Cache-Control':'private, no-store'}})
  if (!metricsEnabled()) return respond(404)
  const h = request.headers
  if (h.has('cookie') || h.has('referer') || h.get('origin') !== process.env.POLL_ORIGIN) return respond(403)
  const user = await session(request)
  if (!user) return respond(403)
  const ip = user.local ? '127.0.0.1' : ingress(h)?.ip
  if (!ip) return respond(403)
  const size = Number(h.get('content-length'))
  if (!(size > 0 && size <= 16) || h.get('content-type')?.split(';')[0] !== 'text/plain') return respond(400)
  const event = await request.text() as ClientEvent
  if (!clientEvents.includes(event)) return respond(400)
  const minute = Math.floor(Date.now()/60000)
  const digest = await sign(user.key, 'events:' + minute + ':' + ip)
  if (!await allowAttempt(database(), digest, minute, 120)) return respond(429)
  await increment(event)
  return respond(204)
})
