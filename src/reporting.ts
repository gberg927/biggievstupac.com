import { clientEvents, type ClientEvent, type EventCode, type EventCounts } from './events'

export interface Reporting {
  EVENTS?: AnalyticsEngineDataset
  EVENT_LIMIT?: RateLimit
  ANALYTICS_ACCOUNT?: string
  ANALYTICS_TOKEN?: string
}

export function record(env: Reporting, code: EventCode) {
  try {
    env.EVENTS?.writeDataPoint({ blobs: [code] })
  } catch {
    // A reporting outage must never interrupt voting.
  }
}

export async function collect(request: Request, env: Reporting) {
  const reject = (status: number) => new Response(null, { status })
  if (!env.EVENTS || !env.EVENT_LIMIT) return reject(404)
  if (request.method !== 'POST') return reject(405)
  const h = request.headers
  if (h.get('origin') !== new URL(request.url).origin || h.has('cookie') || h.has('referer')) return reject(403)
  const size = Number(h.get('content-length'))
  if (!size || size > 16 || !h.get('content-type')?.startsWith('text/plain')) return reject(400)
  const code = await request.text() as ClientEvent
  if (!clientEvents.includes(code)) return reject(400)
  // The limiter receives a short-lived network key only. Never include it in the dataset.
  if (!(await env.EVENT_LIMIT.limit({ key: h.get('CF-Connecting-IP') || 'unknown' })).success) return reject(429)
  record(env, code)
  return reject(204)
}

export async function engagement(env: Reporting): Promise<EventCounts | null> {
  if (!env.ANALYTICS_ACCOUNT || !env.ANALYTICS_TOKEN || !env.EVENTS) return null
  try {
    const response = await fetch('https://api.cloudflare.com/client/v4/accounts/' + env.ANALYTICS_ACCOUNT + '/analytics_engine/sql', {
      method: 'POST', headers: { Authorization: 'Bearer ' + env.ANALYTICS_TOKEN },
      body: "SELECT blob1 AS event, SUM(_sample_interval) AS hits FROM poll_engagement WHERE timestamp >= NOW() - INTERVAL '1' DAY GROUP BY blob1 FORMAT JSON",
      signal: AbortSignal.timeout(5000),
    })
    if (!response.ok) return null
    const { data } = await response.json() as { data: { event: EventCode; hits: number }[] }
    return Object.fromEntries(data.map(row => [row.event, Number(row.hits)]))
  } catch {
    return null
  }
}

export type GroupTotal = { label: string; total: number }
export interface Report {
  total: number
  recent: number
  hour: number
  countries: GroupTotal[]
  sources: GroupTotal[]
  events: EventCounts | null
  generated: string
}

export async function report(env: Reporting & { DB: D1Database }): Promise<Report> {
  const now = Math.floor(Date.now() / 1000)
  const db = env.DB
  const [events, [total, velocity, countries, sources]] = await Promise.all([
    engagement(env),
    db.batch<Record<string, unknown>>([
      db.prepare('SELECT sum(count) AS total FROM tally'),
      db.prepare('SELECT count(*) AS recent, count(CASE WHEN created_at >= ? THEN 1 END) AS hour FROM votes WHERE created_at >= ?').bind(now-3600, now-86400),
      db.prepare("SELECT location AS label, tupac+biggie AS total FROM geography WHERE length(location) <= 2 ORDER BY total DESC LIMIT 8"),
      db.prepare("SELECT coalesce(referral, 'Direct or unknown') AS label, count(*) AS total FROM votes WHERE created_at >= ? GROUP BY referral ORDER BY total DESC LIMIT 8").bind(now-86400),
    ]),
  ])
  return {
    total: Number(total.results[0].total), recent: Number(velocity.results[0].recent),
    hour: Number(velocity.results[0].hour), countries: countries.results as GroupTotal[],
    sources: sources.results as GroupTotal[], events, generated: new Date(now*1000).toISOString(),
  }
}
