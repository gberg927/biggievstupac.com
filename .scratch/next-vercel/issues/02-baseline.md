# Capture existing behavior

Status: resolved
Type: task
Blocked by: none

## Acceptance criteria

Run npm run ci on rebuild. Save API expectations, screenshots at mobile and desktop widths, share metadata and admin denial checks. Use isolated fixtures. Preserve a reproducible baseline.

[Plan](../map.md)

## Comments

## Answer

Verified rebuild at c8c7c68 with Node 24.24.0. From the repository root with dependencies and Playwright Chromium installed, run `npm run ci` then `npx playwright test --config .scratch/next-vercel/capture.config.ts`. Use free ports 8791 and 8792. macOS blocked Chromium in the sandbox. The unrestricted rerun passed lint, type checking, 15 unit tests and 15 browser/API tests. The separate capture test passed.

CI uses local preview portraits. The [capture](../capture.ts) uses dist without legacy photos, simulated Turnstile and a new local D1 directory per run. It seeds 65 votes and confirms Biggie once. Fixture times are relative. Compare layout and state rather than exact timestamps. Re-running now writes to test-results/parity/ and waits for settled percentages and charts.

| State | 375 × 812 | 1440 × 900 |
| --- | --- | --- |
| Ballot | [Mobile](../baseline/ballot-375.png) | [Desktop](../baseline/ballot-1440.png) |
| Pick | [Mobile](../baseline/pick-375.png) | [Desktop](../baseline/pick-1440.png) |
| Results | [Mobile](../baseline/results-375.png) | [Desktop](../baseline/results-1440.png) |
| Statistics | [Mobile](../baseline/stats-375.png) | [Desktop](../baseline/stats-1440.png) |

### Parity checks

- GET /api/health returns ok. GET /api/total exposes only total. GET /api/vote issues an HttpOnly signed voter cookie and returns artist, metrics and siteKey. Recover the stored artist on return.
- POST /api/vote rejects missing or invalid cookies and invalid challenge with 403, invalid artist with 400. Concurrent conflicting submissions and retries return one stored artist and increment the tally once.
- GET /api/results and /api/stats deny unrecognized and unconfirmed visitors with 403. Successful responses use no-store. Results expose tupac and biggie counts. Stats hide Canada's split at nine votes and show France at ten with three Tupac and seven Biggie.
- Preview GET /admin, /admin/ and /api/admin return empty 403 responses even with an asserted owner email.
- [Metadata snapshot](../baseline/metadata.json) covers all three URLs. Each opens an unselected ballot with distinct Open Graph text and a 1200 × 630 PNG.
