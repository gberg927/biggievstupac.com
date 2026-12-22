# Build and test the application skeleton

Status: resolved
Type: task
Blocked by: none

## Acceptance criteria

Serve the prerendered React page and Worker locally. Add Drizzle migrations, separate fixture commands and CI scripts. Prove fixtures refuse production and smoke-test with Vitest and Playwright.

[Specification](../spec.md) · [Plan](../map.md)

## Comments

## Answer

Local prerender, Worker health and D1 migration verified. Both fixture commands ran locally. CI passed three rejection tests and the Chromium smoke test. See [setup](../../../README.md). Remote preview bindings remain in issue 05.
