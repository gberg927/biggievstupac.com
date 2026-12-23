# Move voting and results to route handlers

Status: resolved
Type: task
Blocked by: 03, 04

## Acceptance criteria

Preserve paths, status codes, signed cookies, origin checks, Turnstile hostname and action, trusted geography and shared rate limits. Test retries and returning voters. Keep personalized responses private and uncached. Verify pre-vote total only, ten-vote group threshold and refresh on tab return.

[Plan](../map.md)

## Comments

## Answer

Moved health, total, vote, results and stats to Next.js and PostgreSQL. Added migration 0001 for the shared network budget. CI uses a disposable database and no longer publishes Worker builds. Admin access and metrics remain disabled pending 06.

Verified 19 unit tests, seven PostgreSQL integration tests and 15 browser/API tests. Verified local development voting separately. Hosted ingress and challenge responses were simulated. Verify actual Neon, Vercel and Turnstile integration during 07.
