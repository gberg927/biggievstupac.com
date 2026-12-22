# Deploy isolated previews

Status: ready-for-agent
Type: task
Blocked by: 01, 04

## Acceptance criteria

Run checks and deploy a preview per PR. Demonstrate isolated data, protected admin routes and a tested migration path. Gate public rollout until launch checks pass.

[Specification](../spec.md) · [Plan](../map.md)

## Comments

Local checks-only workflow prepared. Browser tests apply D1 migrations to an isolated test store and deny dashboard access. Per-PR cloud resources and deployment remain pending issue 04 and authorization to publish. See [reporting setup](../../../docs/reporting.md).
