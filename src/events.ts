export const clientEvents = ['ballot','return','confirmed','results','explore','share'] as const
export type ClientEvent = typeof clientEvents[number]
export type EventCode = ClientEvent | 'limited' | 'challenge_failed' | 'repeat'
export type EventCounts = Partial<Record<EventCode, number>>

const seen = new Set<ClientEvent>()
let enabled = false

export function startMeasurement(available: boolean) {
  enabled = available
}

export function measure(code: ClientEvent) {
  if (!enabled || seen.has(code)) return
  seen.add(code)
  void fetch('/api/engagement', {
    method: 'POST', body: code, credentials: 'omit', referrerPolicy: 'no-referrer',
    mode: 'same-origin', keepalive: true,
  }).catch(() => undefined)
}
