# Prepare production and rehearse rollback

Status: ready-for-agent
Type: task
Blocked by: 07

## Acceptance criteria

Update ADR, README, original deployment tickets and workflows after parity. Retain original licensing, domain, quality and launch gates. Record prior DNS and rehearse rollback. Require explicit launch approval before routing traffic. Verify empty production counters, TLS and read-only smoke checks. If writes begin, pause writes and reconcile before rollback. Retire obsolete preview resources and credentials only after separate approval.

[Plan](../map.md)

## Comments
