import type { EventCounts } from './events'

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
