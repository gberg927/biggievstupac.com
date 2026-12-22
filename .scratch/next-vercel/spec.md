# Proposed Next.js and Vercel migration

Move the existing React poll to Next.js App Router on Vercel with Drizzle and Neon Postgres. Keep Turnstile, the design, URLs, API contracts and [poll terminology](../../GLOSSARY.md). Exclude the historical PHP app and local-only portraits from every deployment.

Reconsider [ADR 0001](../../docs/adr/0001-cloudflare.md) for faster local iteration, integrated previews and a portable database. The tradeoff is extra providers and usage costs. Keep the decision provisional until a private preview proves the workflow and budget. Preserve [anonymous voting](../../docs/adr/0002-anonymous-votes.md) and [rebuildable results](../../docs/adr/0003-tallies.md).

## Handoff

Baseline is rebuild at c8c7c68. [Account notes](../biggie-vs-tupac/issues/04-accounts.md) and [preview notes](../biggie-vs-tupac/issues/05-previews.md) record a manually deployed owner-only PR #1 Worker, migrated D1 with one test vote and no production route change. Recheck remote state before acting. Pause Cloudflare deployment token setup and automation. Preserve Access, DNS, secrets and the preview. Check PR_PREVIEWS and pending jobs before pushing. Keep PR #1 as a reference and branch from the verified rebuild tip.

## Release boundary

Target an empty production poll. Never seed from preview. If real votes exist, stop cutover and plan data reconciliation and voter recognition before switching. Keep the existing production destination available through verification. Follow the [execution queue](map.md).
