# Biggie vs Tupac

Use Node 24 and npm. Run `npm ci`, then `npm run dev` to build the static page, migrate local D1 and serve http://127.0.0.1:8787. Restart after frontend edits. Local development serves .preview with temporary legacy portraits. Production builds use dist and exclude those portraits pending licensing. The PHP tree is historical.

Run `npm run generate` after editing src/schema.ts and review the generated migration before applying it with `npm run migrate`.

Optional sample votes use `npm run fixtures:local` or `npm run fixtures:preview`. Both run locally. To inspect the separate preview store run `npx wrangler dev --local --persist-to .wrangler/preview` after building. The placeholder database ID is local only. Remote bindings belong to issue 05.

For CI install Chromium with `npx playwright install --with-deps chromium` and run `npm run ci` with port 8791 free. Playwright builds and starts the Worker automatically.

See the [requirements](PRD.md) and [issue queue](.scratch/biggie-vs-tupac/map.md).
