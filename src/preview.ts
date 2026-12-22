import worker from './worker'
import { owner } from './admin'

type PreviewEnv = Parameters<typeof worker.fetch>[1] & {
  ASSETS: Fetcher
  PREVIEW_HOST: string
}

// Separate entry point. Every request, including static assets, requires Access.
export default {
  async fetch(request: Request, env: PreviewEnv): Promise<Response> {
    const url = new URL(request.url)
    const denied = () => new Response(null, {
      status: 403, headers: { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex' },
    })
    if (url.protocol !== 'https:' || url.hostname !== env.PREVIEW_HOST ||
        !/^bvt-pr-[1-9]\d*\.[a-z0-9-]+\.workers\.dev$/.test(url.hostname) ||
        env.LOCAL_PREVIEW || url.pathname.startsWith('/admin') || url.pathname.startsWith('/api/admin')) {
      return denied()
    }
    if (!await owner(request, env)) return denied()
    const response = url.pathname.startsWith('/api/')
      ? await worker.fetch(request, env) : await env.ASSETS.fetch(request)
    const result = new Response(response.body, response)
    result.headers.set('Cache-Control', 'private, no-store')
    result.headers.set('X-Robots-Tag', 'noindex')
    return result
  },
}
