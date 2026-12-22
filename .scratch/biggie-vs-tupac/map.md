# Delivery plan

[Specification](spec.md) · [Glossary](../../GLOSSARY.md)

## Decisions so far

- Pause further Cloudflare deployment setup during [Next.js and Vercel evaluation](../next-vercel/map.md). Keep the protected PR #1 preview available.

- [Preview workflow](issues/05-previews.md) is gated on a protected environment. PR #1 is live behind owner-only Access. The protected deployment credential and automation check remain open.

- [Owner report](issues/12-admin.md) is implemented locally. Deployment, Access and live metrics remain pending. [Setup and checks](../../docs/reporting.md).

- [Engagement research](issues/11-metrics.md) recommends Web Analytics for traffic and separate per-load action counters. Already-voted loads cannot establish returning people. [Evidence](analytics-sources.md).

- [Sharing](issues/10-sharing.md) uses typography while approved portraits are pending. Shared paths change metadata only.

- [Statistics](issues/09-stats.md) load on demand with a ten-vote group threshold and cumulative UTC snapshots.

- [Global results](issues/08-results.md) use insert-triggered counters and a proportional bar beneath equal portraits.

- [Permanent votes](issues/07-votes.md) use signed browser identity and recover the stored choice after submission.

- [Artist panels](issues/06-panels.md) use legacy photos only in local previews.

- [Foundation](issues/01-foundation.md) serves only dist and isolates preview fixtures in a second local D1 store.

- [Cloudflare hosting](../../docs/adr/0001-cloudflare.md) keeps the application and data together.
- [Anonymous voting](../../docs/adr/0002-anonymous-votes.md) permits shared networks.
- [Rebuildable results](../../docs/adr/0003-tallies.md) preserve historical reporting.

## Work queue

01 is complete. Follow dependencies even when a ticket is ready for its assigned role. Human launch dependencies can proceed alongside development. Ticket 11 documents the proposed measurement contract for ticket 12.

| Ticket | Blocked by |
| --- | --- |
| [01 Build and test the application skeleton](issues/01-foundation.md) | — |
| [02 Secure portrait licenses](issues/02-portraits.md) | — |
| [03 Confirm domain control](issues/03-domain.md) | — |
| [04 Configure deployment accounts](issues/04-accounts.md) | — |
| [05 Deploy isolated previews](issues/05-previews.md) | 01, 04 |
| [06 Build the responsive artist panels](issues/06-panels.md) | 01 |
| [07 Record one permanent vote](issues/07-votes.md) | 01 |
| [08 Reveal and refresh the global tally](issues/08-results.md) | 06, 07 |
| [09 Explore geography and trends](issues/09-stats.md) | 08 |
| [10 Publish branded sharing and public content](issues/10-sharing.md) | 02, 06, 08 |
| [11 Which engagement metrics can Cloudflare measure privately?](issues/11-metrics.md) | — |
| [12 Deliver read-only reporting](issues/12-admin.md) | 05, 07, 11 |
| [13 Verify release readiness](issues/13-quality.md) | 05, 09, 10, 12 |
| [14 Launch the empty production poll](issues/14-launch.md) | 03, 13 |
