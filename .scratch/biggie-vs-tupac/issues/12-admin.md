# Deliver read-only reporting

Status: ready-for-agent
Type: task
Blocked by: 05, 07, 11

## Acceptance criteria

Implement agreed metrics and dashboard panels from the PRD. Verify non-voter measurement, owner access, denial on direct API and preview URLs, and absence of vote mutation controls.

[Specification](../spec.md) · [Plan](../map.md)

## Comments

Local implementation complete. Verified read-only queries against SQLite, signed owner and rejection cases with test keys, blocked preview routes, per-load non-voter and voter event coverage, and an isolated sample UI at 360px and 1200px. Cloudflare Web Analytics traffic and infrastructure details link out to Cloudflare. Analytics ingestion is off by default. Live Access and Analytics Engine validation remain pending 04 and 05. See [reporting setup](../../../docs/reporting.md).

Verified that the preview entry point denies admin HTML and API access even to a valid preview identity. Cloudflare Access setup and live measurement validation are outstanding.

The entire hosted preview now redirects anonymous users to Access, including /admin and /api/admin. The preview Worker also blocks both routes after authentication by design. Production dashboard access and Analytics Engine remain unverified.
