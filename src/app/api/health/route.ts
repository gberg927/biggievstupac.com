import { database } from '../../../postgres/db'
import { votes } from '../../../postgres/schema'
import { endpoint, reply } from '../poll'

export const GET = endpoint(async () => {
  await database().select({ id: votes.id }).from(votes).limit(1)
  return reply({ ok: true })
})
