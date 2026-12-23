import { eq, sql } from 'drizzle-orm'
import { regions, series } from '../stats'
import { database } from './db'
import { geography, history, tally, votes } from './schema'

export async function recorded(id: string) {
  const [voter] = await database().select({
    artist: votes.artist, country: votes.country, region: votes.region,
  }).from(votes).where(eq(votes.voterId, id))
  return voter
}

export async function counts() {
  const rows = await database().select().from(tally)
  const result = { tupac: 0, biggie: 0 }
  for (const row of rows) result[row.artist] = row.count
  return result
}

export async function statistics(voter: {country: string | null; region: string | null}) {
  const [areas, hours] = await database().transaction(async tx => {
    const areas = await tx.select().from(geography)
    const hours = await tx.select().from(history).orderBy(history.hour)
    return [areas, hours] as const
  }, { isolationLevel: 'repeatable read', accessMode: 'read only' })
  const local = voter.country === 'US' && voter.region ? 'US-' + voter.region : voter.country
  return { ...regions(areas), local, series: series(hours, Math.floor(Date.now() / 1000)) }
}

// One atomic limit across processes. Expired windows are pruned on subsequent requests.
export async function allowAttempt(db: ReturnType<typeof database>, key: string, minute: number, limit = 30) {
  const rows = await db.execute(sql`
    WITH expired AS (
      DELETE FROM vote_limits WHERE "window" < now() - interval '2 minutes'
    )
    INSERT INTO vote_limits ("key", "window", attempts)
    VALUES (${key}, to_timestamp(${minute} * 60.0), 1)
    ON CONFLICT ("key") DO UPDATE SET attempts = vote_limits.attempts + 1
    WHERE vote_limits.attempts < ${limit}
    RETURNING attempts
  `)
  return rows.length === 1
}
