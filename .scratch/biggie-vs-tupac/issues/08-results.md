# Reveal and refresh the global tally

Status: resolved
Type: task
Blocked by: 06, 07

## Acceptance criteria

Build rebuildable counters and protected results. Verify anonymous denial, returning voters, reduced motion, hidden tabs, failures, 0–1, ties, rounded ties and totals 99 and 100.

[Specification](../spec.md) · [Plan](../map.md)

## Comments

## Answer

Protected results use two D1 counters and a 20-second visible-tab refresh. Tests cover access, counter repair, ties, thresholds, reduced motion, failed refresh and recovery. The divider moves in a separate bar to preserve both portraits.
