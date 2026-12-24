# Host Next.js on Vercel and store votes in Neon Postgres

Supersedes [the Workers and D1 deployment](0001-cloudflare.md).

Next.js serves the ballot and API in one deployment. PostgreSQL provides the same transaction and trigger behavior locally in Docker and remotely on Neon. Use isolated preview data and signing keys so tests cannot change production totals or issue production voter cookies.

Keep Cloudflare DNS, Turnstile and Access for owner reporting. Validate Access assertions in the application. Build protected Git previews from the migration branch only. Keep production deployment separate.
