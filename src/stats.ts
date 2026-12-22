import type { Counts } from './summary'

export const coasts = {
  West: ['CA', 'OR', 'WA'],
  East: 'ME NH MA RI CT NY NJ DE MD VA NC SC GA FL'.split(' '),
}
export const ranges = { 'All time': 0, '24 hours': 24, '7 days': 168, '30 days': 720, '1 year': 8760 }
export type RangeName = keyof typeof ranges
export type Group = { location: string; total: number; split?: Counts }
export type Point = Counts & { time: number }
export type Stats = {
  groups: Group[]
  local: string | null
  unknown: number
  series: Record<RangeName, Point[]>
}

type Row = Counts & { location: string }
function protect({ location, tupac, biggie }: Row): Group {
  const total = tupac + biggie
  return total < 10 ? { location, total } : { location, total, split: { tupac, biggie } }
}

export function regions(rows: Row[]) {
  const known = rows.filter(row => row.location !== '?')
  const pooled = Object.entries(coasts).map(([location, states]) => {
    const group = { location, tupac: 0, biggie: 0 }
    for (const row of known) {
      if (row.location.startsWith('US-') && states.includes(row.location.slice(3))) {
        group.tupac += row.tupac
        group.biggie += row.biggie
      }
    }
    return group
  })
  const missing = rows.find(row => row.location === '?')
  return {
    unknown: missing ? missing.tupac + missing.biggie : 0,
    groups: [...known, ...pooled].map(protect).sort((a,b) => b.total - a.total),
  }
}

// Each point is a cumulative snapshot at the end of a UTC interval.
export function series(rows: (Counts & { hour: number; firstVote: number })[], now: number) {
  const last = Math.floor(now / 3600)
  const series = {} as Stats['series']
  for (const key of Object.keys(ranges) as RangeName[]) {
    const hours = ranges[key]
    const start = hours ? last - hours + 1 : rows[0]?.hour ?? last
    const step = Math.max(1, Math.ceil((last - start + 1) / 180))
    const points: Point[] = []
    let tupac = 0, biggie = 0, i = 0
    function consume(end: number) {
      while (i < rows.length && rows[i].hour < end) {
        tupac += rows[i].tupac
        biggie += rows[i++].biggie
      }
    }
    consume(start)
    if (tupac + biggie) points.push({ time: start * 3600, tupac, biggie })
    // Preserve the first observed hour even if later samples span many days.
    if (!hours && step > 1) {
      consume(start + 1)
      if (tupac + biggie) points.push({ time: (start + 1) * 3600, tupac, biggie })
    }
    for (let hour = start; hour <= last; hour += step) {
      consume(hour + step)
      if (tupac + biggie) points.push({ time: Math.min(now, (hour + step) * 3600), tupac, biggie })
    }
    series[key] = points
  }
  return series
}
