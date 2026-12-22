import { drizzle } from 'drizzle-orm/d1'
import { votes } from './schema'

export default {
  async fetch(request: Request, env: { DB: D1Database }) {
    if (new URL(request.url).pathname !== '/api/health') {
      return new Response('Not found', { status: 404 })
    }
    await drizzle(env.DB).select({ id: votes.id }).from(votes).limit(1)
    return Response.json({ ok: true })
  },
}
