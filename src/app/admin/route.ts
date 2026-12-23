// Owner authentication is introduced in phase 06.
export function GET() {
  return new Response(null, { status: 403, headers: { 'Cache-Control': 'private, no-store' } })
}
