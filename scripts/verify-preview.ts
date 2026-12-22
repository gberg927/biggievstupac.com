import { setTimeout as sleep } from 'node:timers/promises'

export async function verifyPreview(host: string, team: string, pause: (delay: number) => Promise<void> = sleep) {
  const loginOrigin = 'https://' + team + '.cloudflareaccess.com'
  const routes = ['/', '/pick/tupac/', '/pick/biggie/', '/api/total', '/api/vote', '/api/results', '/api/stats', '/admin', '/api/admin']
  for (const route of routes) {
    const url = 'https://' + host + route
    for (let attempt = 0; ; attempt++) {
      const res = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(10000) })
      await res.body?.cancel()
      const target = new URL(res.headers.get('location') || '', url)
      if (res.status === 302 && target.origin === loginOrigin &&
          target.pathname === '/cdn-cgi/access/login/' + host) break
      // A brand-new workers.dev route may briefly return a Cloudflare 404.
      if (res.status !== 404 || attempt >= 6) {
        throw Error('Expected an Access login for ' + route + ', received ' + res.status)
      }
      await pause(Math.min(1000 * 2 ** attempt, 15000))
    }
  }
}
