import type { EventCode, EventCounts } from '../events'
import type { GroupTotal, Report } from '../reporting'
import { database } from './db'

export function metricsEnabled() {
  return process.env.ENABLE_ENGAGEMENT === 'yes'
}

export async function increment(event: EventCode) {
  await database().$client`
    WITH expired AS (
      DELETE FROM engagement WHERE minute < now() - interval '25 hours'
    )
    INSERT INTO engagement (minute, event, hits)
    VALUES (date_trunc('minute', now()), ${event}, 1)
    ON CONFLICT (minute, event) DO UPDATE SET hits = engagement.hits + 1
  `
}

export async function signal(event: 'limited' | 'repeat' | 'challenge_failed') {
  if (!metricsEnabled()) return
  try {
    await increment(event)
  } catch {
    // Optional measurements must not change the voting response.
  }
}

async function events(): Promise<EventCounts | null> {
  if (!metricsEnabled()) return null
  try {
    const rows = await database().$client`
      SELECT event, sum(hits) AS hits FROM engagement
      WHERE minute > now() - interval '24 hours' GROUP BY event
    `
    return Object.fromEntries(rows.map(row => [row.event, Number(row.hits)]))
  } catch {
    return null
  }
}

export async function report(): Promise<Report> {
  const metrics = await events()
  return database().$client.begin('isolation level repeatable read read only', async sql => {
    const [summary] = await sql`
      SELECT (SELECT sum(count) FROM tally) AS total, count(*) AS recent,
        count(*) FILTER (WHERE created_at >= now() - interval '1 hour') AS hour,
        now() AS generated
      FROM votes WHERE created_at >= now() - interval '24 hours'
    `
    const countries = await sql<GroupTotal[]>`
      SELECT location AS label, (tupac + biggie)::float8 AS total
      FROM geography WHERE length(location) <= 2 ORDER BY total DESC, label LIMIT 8
    `
    const sources = await sql<GroupTotal[]>`
      SELECT coalesce(referral, 'Direct or unknown') AS label, count(*)::float8 AS total
      FROM votes WHERE created_at >= now() - interval '24 hours'
      GROUP BY referral ORDER BY total DESC, label LIMIT 8
    `
    return { total: Number(summary.total), recent: Number(summary.recent), hour: Number(summary.hour),
      generated: new Date(summary.generated).toISOString(), countries, sources, events: metrics }
  })
}
