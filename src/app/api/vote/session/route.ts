import { endpoint, reply, session, voterCookie } from '../../poll'

// Establish identity before the write so a lost submission response can be recovered.
export const POST = endpoint(async request => {
  const user = await session(request)
  if (!user) return reply({}, 503)
  if (request.headers.get('origin') !== user.origin.origin) return reply({}, 403)
  const cookie = user.id ? undefined : await voterCookie(user.key, user.local)
  return reply({ ok: true }, 200, cookie)
})
