# Port the public pages

Status: resolved
Type: task
Blocked by: 01, 02

## Acceptance criteria

Reuse React components and CSS. Statically render / and both /pick/{artist}/ routes with unselected ballots, canonical metadata and matching share cards. Test hydration, lazy charts and local refresh. Keep Vitest and exclude legacy photos.

[Plan](../map.md)

## Comments

## Answer

Ported all three routes to Next.js App Router on migration/next-vercel. The static export in dist stays compatible with the existing Worker. Remove export mode and the loopback dev proxy when Phase 05 moves APIs into Next.js. npm run dev starts Next.js on 127.0.0.1:3000 and Wrangler on 8787. Legacy photos remain confined to explicit local previews.

Lint, type checking, 15 Vitest cases, 15 Playwright cases and the separate capture passed. A temporary browser check verified Fast Refresh kept a Pick through a heading edit and the dev proxy accepted a synthetic vote. The heading was restored. The production export contains no legacy photos. Map and trend scripts arrived only after exploration.

All original metadata values remain present. Ballot and Pick pixels matched at 375 and 1440 px. The original results captured moving percentages and mobile statistics captured a loading placeholder. The capture now waits for final numbers and the trend chart in test-results/parity/. Compare those states functionally.
