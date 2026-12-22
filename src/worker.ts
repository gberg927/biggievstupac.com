import { drizzle } from 'drizzle-orm/d1'
import { votes } from './schema'

export default {
  async fetch(request: Request, env: { DB: D1Database }) {
    const db = drizzle(env.DB)
    switch (new URL(request.url).pathname) {
      case '/api/total':
        return Response.json({ total: await db.$count(votes) })
      case '/api/health':
        await db.select({ id: votes.id }).from(votes).limit(1)
        return Response.json({ ok: true })
      default:
        return new Response('Not found', { status: 404 })
    }
  },
}
