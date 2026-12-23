export const encode = (s: string) => new TextEncoder().encode(s)
export async function sign(key: CryptoKey, value: string) {
  const signature = await crypto.subtle.sign('HMAC', key, encode(value))
  return btoa(String.fromCharCode(...new Uint8Array(signature)))
}

export async function identity(key: CryptoKey, cookie: string) {
  const match = cookie.match(/(?:^|;\s*)voter=([0-9a-f-]{36})\.([A-Za-z0-9+/]{43}=)(?:;|$)/)
  if (!match) return
  const bytes = Uint8Array.from(atob(match[2]), c => c.charCodeAt(0))
  if (await crypto.subtle.verify('HMAC', key, bytes, encode(match[1]))) return match[1]
}

export function metadata(cf: {country?: string; regionCode?: string}, ua: string, source: unknown) {
  let referral = null
  if (typeof source === 'string' && /^https?:\/\//i.test(source)) {
    if (URL.canParse(source)) referral = new URL(source).hostname || null
  }
  const country = cf.country && /^[A-Z]{2}$/.test(cf.country) && cf.country !== 'XX' ? cf.country : null
  return {
    country, region: country && cf.regionCode || null, referral,
    device: !ua ? null : /ipad|tablet/i.test(ua) ? 'tablet' : /mobile|android/i.test(ua) ? 'mobile' : 'desktop',
  }
}

export async function verify(token: unknown, secret: string, hostname: string) {
  if (!secret || typeof token !== 'string' || !token || token.length > 2048) return false
  const result = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST', body: new URLSearchParams({ secret, response: token }),
    signal: AbortSignal.timeout(8000),
  })
  if (!result.ok) return false
  const check = await result.json() as { success: boolean; hostname: string; action: string }
  return check.success === true && check.hostname === hostname && check.action === 'vote'
}
