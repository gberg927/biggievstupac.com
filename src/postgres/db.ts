import postgres from 'postgres'
import { drizzle } from 'drizzle-orm/postgres-js'
import { eq } from 'drizzle-orm'
import { votes } from './schema'

export function connect(url: string) {
  const target = new URL(url)
  if (target.hostname.endsWith('.neon.tech')) target.searchParams.set('sslmode', 'verify-full')
  return drizzle(postgres(target.href, { prepare: false, max: 4, idle_timeout: 20 }))
}

let runtime: ReturnType<typeof connect> | undefined

export function database() {
  if (runtime) return runtime
  const url = process.env.DATABASE_URL
  if (!url) throw Error('DATABASE_URL is required')
  const { hostname } = new URL(url)
  if (hostname.endsWith('.neon.tech') && !hostname.includes('-pooler.')) {
    throw Error('Use the pooled Neon endpoint for DATABASE_URL')
  }
  return runtime = connect(url)
}

export async function recordVote(db: ReturnType<typeof connect>, vote: typeof votes.$inferInsert) {
  const [inserted] = await db.insert(votes).values(vote)
    .onConflictDoNothing({ target: votes.voterId }).returning({ artist: votes.artist })
  if (inserted) return inserted.artist
  // A second statement sees a conflicting transaction that committed during INSERT.
  const [prior] = await db.select({ artist: votes.artist }).from(votes)
    .where(eq(votes.voterId, vote.voterId))
  return prior.artist
}
