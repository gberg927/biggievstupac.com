# Biggie vs Tupac

Use Node 24, npm and Docker. Run `npm ci`, then `npm run dev` and open http://127.0.0.1:3000. The local launcher creates a fresh PostgreSQL 17 container and signing key for each run. Local votes and voter recognition reset on restart. Existing D1 stores remain untouched.

`npm run build` prerenders the public pages and builds dynamic Next.js Route Handlers. The PHP and Cloudflare implementations are historical. CI runs checks only while Vercel previews are pending.

For CI install Chromium with `npx playwright install --with-deps chromium` and run `npm run ci` with port 8791 free. Playwright builds Next.js and starts an isolated seeded database.

See the [requirements](PRD.md) and [issue queue](.scratch/biggie-vs-tupac/map.md).

## PostgreSQL migration

Run `npm run test:postgres` with Docker running. It creates a disposable PostgreSQL 17 container on a random loopback port, runs migrations and integration tests, then stops it. No database URLs are needed. This suite also runs in `npm run ci`.

For a persistent database, export connection strings in the shell. The CLI reads the process environment directly. Keep credentials out of Git.

- Set `DATABASE_URL` to the pooled Neon endpoint for the Node runtime. The shared client uses up to four connections per process with prepared statements disabled.
- Set `DATABASE_URL_UNPOOLED` to the direct endpoint only for maintenance. Check the target before running migrations or repairs.
- Run `npm run pg:generate` after editing `src/postgres/schema.ts`. Review SQL under `drizzle-postgres` and maintain the insert trigger explicitly when counters change. Apply with `npm run pg:migrate`.
- For 65 synthetic votes use `npm run pg:fixtures` after migration. The command accepts only a local `127.0.0.1` URL for database `poll_local` without query parameters, outside production.
- Run `npm run pg:rebuild` to regenerate the global tally, geography and UTC history in a single transaction. Inserts wait until repair completes. Reads can continue. Run the SQL through this command so the transaction and lock cover the entire repair.

## Voting

The launcher supplies a simulated challenge on loopback. For Vercel use direct ingress and set POLL_ORIGIN to the exact HTTPS origin without a trailing slash. Set separate COOKIE_SECRET, TURNSTILE_SECRET and TURNSTILE_SITE_KEY values per environment. Leave LOCAL_PREVIEW unset. Verify real challenges and platform headers on the private pilot. Rotating COOKIE_SECRET invalidates voter recognition.

PostgreSQL allows 30 attempts per network per UTC minute across instances. The key uses a minute-specific HMAC. Later requests prune old windows. Only the total is public. Recognized voters can read the split and statistics. Results refresh every 20 seconds while visible and on tab return.

## Statistics preview

Run `npm run preview:stats` and open http://127.0.0.1:8794. This separate local PostgreSQL database contains synthetic votes including nine in Canada and ten in France. Confirm a pick there and open Explore stats. Selecting a location in the map or ranking shows its breakdown once it reaches ten votes. Both the initial page and results defer the map and trend code until exploration.

Statistics are a snapshot at opening. Close and reopen to update. Group totals include small samples but only the server can read their splits. Votes with unknown geography contribute to global history. Charts sample cumulative counts by UTC hour, including the partial current hour. Longer intervals combine hours to bound chart size. One year uses 365 days. Run `npm run pg:rebuild` to recompute global, geographic and hourly counters in the configured maintenance database from the append-only votes.

## Sharing and public content

The build generates the same unselected ballot for /, /pick/tupac/ and /pick/biggie/ with distinct metadata and 1200×630 PNG cards. Share actions use the current origin so local previews stay local. Canonical and preview metadata use https://biggievstupac.com. Check crawler previews after the domain is live.

Only `npm run preview:local` (port 8787) and `npm run preview:stats` serve the temporary portraits over loopback. Issue 02 tracks approved files, usage permissions and required credits. Issue 10 remains open for their integration. The contact URL currently leads to the homepage.

## Read-only reporting

The owner dashboard requires production Cloudflare Access on a dedicated hostname. Engagement reporting is off by default. Run `npm run preview:admin` for the [sample dashboard](http://127.0.0.1:8795). See [reporting setup](docs/reporting.md) for the deployment gates, owner policy, optional analytics bindings and test procedure.
