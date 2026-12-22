# Biggie vs Tupac

Use Node 24 and npm. Run `npm ci`, then `npm run dev` to build the static page, migrate local D1 and serve http://127.0.0.1:8787. Restart after frontend edits. Local development serves .preview with temporary legacy portraits. Production builds use dist and exclude those portraits pending licensing. The PHP tree is historical.

Run `npm run generate` after editing src/schema.ts and review the generated migration before applying it with `npm run migrate`.

Optional sample votes use `npm run fixtures:local` or `npm run fixtures:preview`. Both run locally. To inspect the separate preview store run `npx wrangler dev --local --persist-to .wrangler/preview` after building. The placeholder database ID is local only. Remote bindings belong to issue 05.

For CI install Chromium with `npx playwright install --with-deps chromium` and run `npm run ci` with port 8791 free. Playwright builds and starts the Worker automatically.

See the [requirements](PRD.md) and [issue queue](.scratch/biggie-vs-tupac/map.md).

## Voting

Run npm run dev for local D1 voting. The CLI supplies LOCAL_PREVIEW=yes for localhost and 127.0.0.1 only. This uses a local signing key and simulated challenge. Playwright writes to .wrangler/tests.

Before remote use, bind the migrated D1 database, set a separate random COOKIE_SECRET and TURNSTILE_SECRET as Worker secrets per environment and supply TURNSTILE_SITE_KEY for the allowed hostname. Keep LOCAL_PREVIEW unset. Verify a real challenge over HTTPS. Rotating COOKIE_SECRET invalidates existing voter recognition. The rate limiter allows 30 submissions per minute per network key, shared by browsers on that network.

## Global tally

Run `npm run migrate` before starting an updated local Worker. Migration 0002 backfills existing votes and increments the matching counter on each successful insert. For a local repair run `npm run rebuild`. This replaces both counters in one SQL statement, preserving votes. Only the public total is available before voting. Signed voters receive the split from `/api/results`. Visible results refresh after 20 seconds and on tab return.
