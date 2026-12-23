import { counts } from '../../../postgres/poll'
import { endpoint, reply } from '../poll'

export const GET = endpoint(async () => {
  const { tupac, biggie } = await counts()
  return reply({ total: tupac + biggie })
})
