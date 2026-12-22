# Configure deployment accounts

Status: ready-for-human
Type: task
Blocked by: none

## Acceptance criteria

Connect GitHub and Cloudflare, approve least-privilege deployment access and designate the dashboard owner. Keep secrets outside the repository.

[Specification](../spec.md) · [Plan](../map.md)

## Comments

Owner designated in ignored local settings. Wrangler login succeeded. Keep changes local per owner request. Repository integration, deployment permissions and live Access policy remain pending.

The owner authorized publishing rebuild and opening a draft PR. SSH push succeeded. Cloudflare reported an active zone and a configured Workers subdomain. Zero Trust enrollment, GitHub CLI login and protected environment setup were still pending at the last check.
