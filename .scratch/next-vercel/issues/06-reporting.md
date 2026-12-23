# Protect reporting and preserve metrics

Status: resolved
Type: task
Blocked by: 05

## Acceptance criteria

Select owner authentication and analytics storage within budget. Deny unauthorized requests to /admin and /api/admin independently of preview protection. Preserve preview admin denial, read-only queries and opt-in aggregate events. Test allowed and denied identities.

[Plan](../map.md)

## Comments

## Answer

Reused signed Cloudflare Access on a dedicated production owner origin to preserve direct Vercel ingress for the poll. PostgreSQL stores optional minute-level counters without a separate analytics subscription. [Setup and verification](../../../docs/reporting.md).

Local checks passed with 19 unit, 9 PostgreSQL and 15 browser/API tests. Signed owner access, unrelated identity denial, preview denial, aggregate-only collection, optional metrics failure isolation and vote checks use local fixtures. Hosted login and deployment configuration remain pending.
