# Deploy isolated previews

Status: ready-for-agent
Type: task
Blocked by: 01, 04

## Acceptance criteria

Run checks and deploy a preview per PR. Demonstrate isolated data, protected admin routes and a tested migration path. Gate public rollout until launch checks pass.

[Specification](../spec.md) · [Plan](../map.md)

## Comments

Local checks-only workflow prepared. Browser tests apply D1 migrations to an isolated test store and deny dashboard access. Per-PR cloud resources and deployment remain pending issue 04 and authorization to publish. See [reporting setup](../../../docs/reporting.md).

Added an opt-in workflow with a distinct Worker and D1 name for each PR. Wrangler dry runs and all migrations passed in two isolated local stores. One synthetic vote produced tallies of 1 and 0. Signed tests covered assets, owner access and unconditional preview admin denial. Remote deployment and smoke tests remain pending account setup.
