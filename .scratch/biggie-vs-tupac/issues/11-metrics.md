# Which engagement metrics can Cloudflare measure privately?

Status: resolved
Type: research
Blocked by: none

## Acceptance criteria

Check first-party documentation and test event coverage. Specify conversion denominators, repeat visitor limitations, privacy implications and any extra instrumentation needed. Record findings before implementing tracking.

[Specification](../spec.md) · [Plan](../map.md)

## Comments

## Answer

Use Cloudflare Web Analytics for visits, page views, referral traffic and performance. Keep D1 authoritative for votes and velocity. For engagement, add a separate Workers Analytics Engine dataset in Issue 12. [Cloudflare documentation and limitations](../analytics-sources.md) explain why traffic totals alone cannot measure actions or returning people.

### What the app exposes today

Ran [the local Playwright probe](../coverage.spec.ts) on the isolated test database. Repeat from the root with `npx playwright test .scratch/biggie-vs-tupac/coverage.spec.ts --reporter=list`. The probe uses a fresh browser, local challenge simulation and a clipboard stub. It records request methods and paths only. One synthetic vote is added to the test database per run.

| Action | Observed local requests | Consequence |
| --- | --- | --- |
| Open the Biggie link, then reload before voting | Each loaded HTML, GET /api/vote and GET /api/total | Both are eligible ballot loads. The link also allowed a Tupac vote. |
| Pick Tupac and cancel | None | No vote or navigation |
| Confirm Tupac | POST /api/vote, GET /api/vote, GET /api/results | Counting session checks doubles some loads. A POST can also be a retry. |
| Open sharing and copy | None | Measure intent in the UI. No evidence of delivery. |
| Open stats twice | One GET /api/stats each time | Two requests can represent one engaged page. |
| Reload after voting | HTML, GET /api/vote and GET /api/results | Already-voted load. Automatic results refreshes also call the results endpoint. |

The route stayed /pick/biggie/ throughout. No local Web Analytics beacon was present. This verifies app behavior only. Live beacon injection, API permissions and ingestion remain unverified until deployment.

### Recommended dashboard contract

Use production traffic only. Show the same UTC reporting window for each numerator and denominator. Sum weighted counts before dividing. Show unavailable for a zero denominator. Label client rates as estimates. Delivery loss, sampling, blocked scripts, and time boundaries can distort ratios. Flag inconsistent totals instead of silently clamping them.

| Metric | Numerator | Denominator |
| --- | --- | --- |
| Ballot conversion | First confirmation on an eligible load that resolves to a recorded vote, including successful recovery | Loads that initially displayed a usable unvoted ballot |
| Already-voted loads | Initial session responses with an existing vote | All successful initial session responses |
| Stats exploration | Results loads that first render statistics successfully | Loads that successfully displayed results |
| Share intent | Results loads with a first Share my pick activation, even if the sheet is dismissed | Loads that successfully displayed results |

A load means one document lifetime. A reload or another tab starts another load. Use in-memory flags only. Distinguish the first session response from post-submit recovery. A load can expose both the ballot and results. Count each milestone at most once, excluding retries, cancelling a pick, closing sharing, polling, and reopening stats. A recovered vote in another tab may qualify as a conversion on both pages. For exact new votes use D1 insertion counts. Never add client events to vote totals.

Include non-voters through traffic and eligible loads. Do not subtract votes from visits to estimate unique non-voters. For example, one browser loading the ballot twice, voting once and reloading results produces 1/2 ballot conversion and 1/3 already-voted loads. Neither ratio measures people. Report no unique or returning-person rate. Cookie loss, shared browsers and returning non-voters prevent that interpretation. Label D1 referral domains as voter referrals, separate from traffic referrals. An inbound pick path cannot prove a vote or a successful share.

### Implementation handoff to Issue 12

- Emit fixed event names for ballot ready, already voted on arrival, vote confirmed, results ready, stats rendered and share clicked. Derive the initial session denominator from the first two. Use the same collection channel for both sides of each ratio. Keep native sharing in the click handler without waiting for analytics.
- Use a same-origin Worker endpoint with credentials omitted and no referrer. Accept only small allowlisted event codes. Validate origin, method and size, limit abuse, and ignore malformed events. Treat client counters as untrusted. A metrics outage must never block voting or sharing.
- Keep the dataset independent of D1. Send no artist, URL, pick path, voter ID, cookie, raw IP, user agent, exact location or free text. No new persistent identifiers. Review request logs and beacon path collection separately, especially the artist-specific share URLs. Update the privacy notice before enabling collection.
- Query only aggregate counts behind Cloudflare Access with server-side credentials. Separate traffic from conversions. Check the request budget including the 20-second results poll. Use a separate preview dataset for verification.
- On preview, repeat the probe with an unvoted abandonment, a successful vote, a lost response, blocked analytics, two stats opens, cancelled native share and reload. Verify each expected milestone once, no metrics from polling, no sensitive payloads and no production writes. Compare dashboard queries with preview events before enabling production.

No production instrumentation was added or enabled for this research.
