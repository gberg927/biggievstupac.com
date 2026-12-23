import { statistics, recorded } from '../../../postgres/poll'
import { endpoint, reply, session } from '../poll'

export const GET = endpoint(async request => {
  const user = await session(request)
  if (!user) return reply({}, 503)
  const voter = user.id && await recorded(user.id)
  if (!voter) return reply({}, 403)
  return reply(await statistics(voter))
})
