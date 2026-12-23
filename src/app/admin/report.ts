import { owner } from '../../admin'
import { dashboard } from '../../dashboard'
import { report } from '../../postgres/report'

export async function ownerReport(request: Request, json: boolean) {
  const headers = new Headers({
    'Cache-Control': 'private, no-store',
    'X-Robots-Tag': 'noindex, nofollow',
    'Referrer-Policy': 'no-referrer',
    'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
  })
  const { VERCEL_ENV, ADMIN_ORIGIN, ACCESS_TEAM, ACCESS_AUD, OWNER_EMAIL } = process.env
  const host = request.headers.get('host')
  if (VERCEL_ENV !== 'production' || process.env.VERCEL !== '1' || !host ||
      ADMIN_ORIGIN !== 'https://' + host || request.headers.get('x-forwarded-proto') !== 'https' ||
      !await owner(request, { ACCESS_TEAM, ACCESS_AUD, OWNER_EMAIL })) {
    return new Response(null, {status:403, headers})
  }
  try {
    const data = await report()
    if (json) return Response.json(data, {headers})
    headers.set('Content-Type', 'text/html; charset=utf-8')
    return new Response(dashboard(data), {headers})
  } catch {
    return new Response('Report unavailable.', {status:503, headers})
  }
}
