# Run the poll on Cloudflare

Superseded by [Next.js and Postgres](0004-next-postgres.md).

The single public page can be prerendered with Vite and served through Workers Static Assets alongside a Worker API and D1. This keeps hosting and data in one account with a low starting cost. We accept SQLite semantics and Cloudflare bindings over the portability of a separate PostgreSQL service.
