# Biggie vs Tupac

Use Node 24 and npm. Run `npm ci`, then `npm run dev` and open http://127.0.0.1:3000. Next.js provides Fast Refresh and proxies /api to local Wrangler on port 8787. Leave both ports free. The Worker and D1 remain in use through the frontend migration. The PHP tree is historical.

`npm run build` generates artwork in public and exports the App Router pages into dist. Development and production exclude legacy portraits. For a local-only preview with temporary portraits run `npm run preview:local` instead on port 8787.

Run `npm run generate` after editing src/schema.ts and review the generated migration before applying it with `npm run migrate`.

Optional sample votes use `npm run fixtures:local` or `npm run fixtures:preview`. Both run locally. To inspect the separate preview store run `npm run preview:stats` after building. The placeholder database ID is local only. Remote bindings belong to issue 05.

For CI start Docker, install Chromium with `npx playwright install --with-deps chromium` and run `npm run ci` with port 8791 free. Playwright builds and starts the Worker automatically.

See the [requirements](PRD.md) and [issue queue](.scratch/biggie-vs-tupac/map.md).

## PostgreSQL migration

The Worker still serves votes from D1. The PostgreSQL implementation lives in `src/postgres` alongside the original D1 schema until the API moves. No D1 records are imported.

Run `npm run test:postgres` with Docker running. It creates a disposable PostgreSQL 17 container on a random loopback port, runs migrations and integration tests, then stops it. No database URLs are needed. This suite also runs in `npm run ci`.

For a persistent database, export connection strings in the shell. The CLI reads the process environment directly. Keep credentials out of Git.

- Set `DATABASE_URL` to the pooled Neon endpoint for the future Node runtime. The shared client uses up to four connections per process with prepared statements disabled.
- Set `DATABASE_URL_UNPOOLED` to the direct endpoint only for maintenance. Check the target before running migrations or repairs.
- Run `npm run pg:generate` after editing `src/postgres/schema.ts`. Review SQL under `drizzle-postgres` and maintain the insert trigger explicitly when counters change. Apply with `npm run pg:migrate`.
- For 65 synthetic votes use `npm run pg:fixtures` after migration. The command accepts only a local `127.0.0.1` URL for database `poll_local` without query parameters, outside production.
- Run `npm run pg:rebuild` to regenerate the global tally, geography and UTC history in a single transaction. Inserts wait until repair completes. Reads can continue. Run the SQL through this command so the transaction and lock cover the entire repair.

## Voting

Run npm run dev for local D1 voting. The CLI supplies LOCAL_PREVIEW=yes for localhost and 127.0.0.1 only. This uses a local signing key and simulated challenge. Playwright writes to .wrangler/tests.

Before remote use, bind the migrated D1 database, set a separate random COOKIE_SECRET and TURNSTILE_SECRET as Worker secrets per environment and supply TURNSTILE_SITE_KEY for the allowed hostname. Keep LOCAL_PREVIEW unset. Verify a real challenge over HTTPS. Rotating COOKIE_SECRET invalidates existing voter recognition. The rate limiter allows 30 submissions per minute per network key, shared by browsers on that network.

## Global tally

Run `npm run migrate` before starting an updated local Worker. Migration 0002 backfills existing votes and increments the matching counter on each successful insert. For a local repair run `npm run rebuild`. This replaces both counters in one SQL statement, preserving votes. Only the public total is available before voting. Signed voters receive the split from `/api/results`. Visible results refresh after 20 seconds and on tab return.

## Statistics preview

Run `npm run preview:stats` and open http://localhost:8794. This separate local D1 database contains synthetic votes including nine in Canada and ten in France. Confirm a pick there and open Explore stats. Selecting a location in the map or ranking shows its breakdown once it reaches ten votes. Both the initial page and results defer the map and trend code until exploration.

Statistics are a snapshot at opening. Close and reopen to update. Group totals include small samples but only the Worker can read their splits. Votes with unknown geography contribute to global history. Charts sample cumulative counts by UTC hour, including the partial current hour. Longer intervals combine hours to bound chart size. One year uses 365 days. Run `npm run rebuild` to recompute global, geographic and hourly counters in the default local database from the append-only votes.

## Sharing and public content

The build generates the same unselected ballot for /, /pick/tupac/ and /pick/biggie/ with distinct metadata and 1200×630 PNG cards. Share actions use the current origin so local previews stay local. Canonical and preview metadata use https://biggievstupac.com. Check crawler previews after the domain is live.

Keep legacy photos confined to .preview. Issue 02 tracks approved files, usage permissions and required credits. Issue 10 remains open for their integration. The contact URL currently leads to the homepage.

## Read-only reporting

Run `npm run preview:admin` for the [sample dashboard](http://127.0.0.1:8795). See [reporting setup](docs/reporting.md) for the deployment gates, owner policy, optional analytics bindings and test procedure.
