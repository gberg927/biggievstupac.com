# Port votes and counters to Postgres

Status: resolved
Type: task
Blocked by: 01, 02

## Acceptance criteria

Use local Postgres for tests and a pooled runtime connection on Neon. Port Drizzle schema, migrations, fixtures and rebuild scripts. Race duplicate submissions and prove one vote and one counter increment. Verify rollback, UTC history, unknown geography and rebuild equality.

[Plan](../map.md)

## Comments

## Answer

Implemented the parallel [Postgres schema](../../../src/postgres/schema.ts), [migration](../../../drizzle-postgres/0000_poll.sql) and [runtime client](../../../src/postgres/db.ts). Phase 05 can call recordVote with the verified voter identifier and server-derived metadata. D1 remains active until the API changes.

PostgreSQL 17 tests exercised 16 simultaneous conflicting submissions, rollback of votes and failed repairs, UTC boundaries, unknown geography and exact reconstruction from 65 synthetic votes. The separate CLI smoke test returned 27 Tupac and 38 Biggie votes after repair. The full suite passed with 19 unit tests, five PostgreSQL tests and 15 browser/API tests. Drizzle reported no schema drift.

The runtime expects a pooled Neon URL. Maintenance uses a direct connection. Neither credential was configured here. Verify the live Neon connection and isolation during the private pilot. No remote data changed. [Commands](../../../README.md#postgresql-migration).
