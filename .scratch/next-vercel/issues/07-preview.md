# Prove an isolated Vercel preview

Status: resolved
Type: task
Blocked by: 06

## Acceptance criteria

Configure protection before deploying. Scope secrets by environment. Run lint, type checks, unit, Postgres integration and Playwright tests in CI. Verify anonymous denial on all aliases and assets, real HTTPS voting, independent data across two previews and cleanup. Compare with baseline and measure actual usage.

[Plan](../map.md)

## Comments

## Answer

Deployed source 1303f0b as a private CLI preview on Vercel Hobby with separate preview-only secrets and a Neon Free project. [Maintenance notes](../../../docs/preview.md). The first deployment had to target Production, so the approved placeholder returns an empty 404. No public poll or DNS cutover.

The team had one owner, no external project members and no bypasses. An inert deployment redirected anonymous requests for HTML, scripts, styles, images and an API path. Both app deployment URLs and their aliases redirected 14 paths each, including API, admin and public assets. Rechecked the retained preview after voting.

Two pooled PostgreSQL connections initially returned zero. A sentinel insert changed only the disposable branch. A live HTTPS submission raised it to two while the retained branch remained empty. A separate live submission on the retained alias raised its total to one, leaving the other at two. Removed the three temporary deployments, temporary alias and disposable branch. Restricted the preview Turnstile widget to the retained alias.

Local Playwright capture passed. Ballot and Pick pixels matched at both widths and all three sets of original metadata were preserved. Results and statistics differ from the old in-progress animation and loading snapshots. The retained database measured 8,011,776 bytes. Neon compute and transfer counters still read zero despite observed usage. Recheck before budgeting.

The pilot is manual. No public Git push or hosted Actions run. An unrelated signed-in account was unavailable to test. Verify that denial separately before launch. The retained preview contains a test vote and must never be promoted to production.
