# Port votes and counters to Postgres

Status: ready-for-agent
Type: task
Blocked by: 01, 02

## Acceptance criteria

Use local Postgres for tests and a pooled runtime connection on Neon. Port Drizzle schema, migrations, fixtures and rebuild scripts. Race duplicate submissions and prove one vote and one counter increment. Verify rollback, UTC history, unknown geography and rebuild equality.

[Plan](../map.md)

## Comments
