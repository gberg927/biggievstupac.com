# Owner reporting

Run `npm run preview:admin` for the fixed sample dashboard on http://127.0.0.1:8795. It cannot access a database. The real routes deny local and preview requests even with a valid production identity.

## Production setup

1. Apply the PostgreSQL migrations with `npm run pg:migrate` using the direct connection. The app uses the pooled DATABASE_URL.
2. Use a dedicated hostname such as owner.biggievstupac.com for the same Vercel production deployment. Keep the public POLL_ORIGIN on direct Vercel ingress for voting. Configure Cloudflare Access on the entire owner hostname, permit only the designated owner and bypass caching. Verify domain ownership, TLS and host forwarding before use.
3. Set ADMIN_ORIGIN to the exact HTTPS owner origin without a trailing slash. Set ACCESS_TEAM to the team slug, ACCESS_AUD to the application audience and OWNER_EMAIL to the designated email. Scope these settings to production. The handlers require VERCEL=1 and VERCEL_ENV=production. They [verify the signed Access assertion](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/) including issuer, audience, expiration, subject and email before querying PostgreSQL.
4. Verify /admin, /admin/ and /api/admin with the owner and an unrelated account. Check that direct deployment URLs, poll URLs and previews deny access. Confirm an authenticated POST gets 405 and successful GETs have private, no-store responses. Remove access in both the Access policy and app settings when changing owners.

The report uses a read-only transaction for totals, velocity, countries and referral domains. The optional event query is a separate SELECT so missing event data leaves vote reporting available. The app uses its existing database credentials. The dashboard exposes no mutation endpoints.

## Optional engagement

Only set ENABLE_ENGAGEMENT=yes after reviewing privacy and usage. Leave it unset to stop collection. No separate analytics service is required. Enable it in an isolated preview first and check database usage and request volume before production. Never use production data in previews.

Browsers send one fixed code per milestone per document without cookies or referrers. The server accepts at most 120 valid event submissions per network per minute using a distinct limiter key from voting. It separately counts rate limits, failed challenges and retries. These checks can include legitimate users. The engagement table stores only minute, event and count. Writes prune buckets older than 25 hours. If collection stops, remaining rows persist until cleanup resumes.

The dashboard covers the last 24 hours at minute resolution. Initial loads combine eligible ballots and previously recognized voters. Conversion uses confirmations per eligible ballot. Exploration and share intent use results loads. Reloads count again and delivery can be blocked. These counters cannot establish unique visitors, completed shares or confirmed bots. Consult Vercel and Neon separately for platform usage.

## Verification

Run `npm run ci` with Docker and Playwright Chromium. Tests use temporary PostgreSQL, generated signing keys and simulated Access responses. Live owner login, deployment protection and event delivery require hosted verification.
