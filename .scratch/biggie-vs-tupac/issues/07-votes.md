# Record one permanent vote

Status: resolved
Type: task
Blocked by: 01

## Acceptance criteria

Create the vote schema and Worker endpoints. Verify cookies, Turnstile and rate limits. Race conflicting submissions, retry lost responses and test shared networks, absent location and sanitized referral data.

[Specification](../spec.md) · [Plan](../map.md)

## Comments

## Answer

GET /api/vote establishes identity. POST records the first choice. Tests cover same-network browsers, competing requests, lost responses, metadata, cookies, rate limiting and mocked Turnstile. Live verification requires remote credentials.
