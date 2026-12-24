# Migration execution plan

[Proposal and handoff](spec.md) · [Existing release queue](../biggie-vs-tupac/map.md)

## Decisions so far

- [10 Voter cookie](issues/10-cookie.md) delays issuance until confirmation. See [launch checks](issues/08-launch.md).

- [09 Footer](issues/09-footer.md) keeps Privacy available before voting and moves the explanation into Explore stats.

- [01 Hosting review](issues/01-feasibility.md) supports a limited personal pilot. Production awaits protection, isolation and usage tests.
- [02 Baseline](issues/02-baseline.md) passed on rebuild at c8c7c68. Eight screenshots and three metadata records are saved.
- [03 Next.js frontend](issues/03-frontend.md) passed local parity checks.
- [04 PostgreSQL](issues/04-database.md) passed local integration and repair tests.
- [05 Next.js API](issues/05-api.md) passed local checks. Verify pooled Neon connectivity during the isolated pilot.

- [06 Owner reporting](issues/06-reporting.md) passed local checks. Preview admin routes remain denied.

- [07 Private pilot](issues/07-preview.md) verified HTTPS voting and database isolation. Keep production on hold pending release gates, access verification and usage review.

## Work queue

- [01 Verify private hosting and cost](issues/01-feasibility.md) · Dependencies none
- [02 Capture existing behavior](issues/02-baseline.md) · Dependencies none
- [03 Port the public pages](issues/03-frontend.md) · Dependencies 01, 02
- [04 Port votes and counters to Postgres](issues/04-database.md) · Dependencies 01, 02
- [05 Move voting and results to route handlers](issues/05-api.md) · Dependencies 03, 04
- [06 Protect reporting and preserve metrics](issues/06-reporting.md) · Dependencies 05
- [07 Prove an isolated Vercel preview](issues/07-preview.md) · Dependencies 06
- [08 Prepare production and rehearse rollback](issues/08-launch.md) · Dependencies 07
- [07b Retire legacy hosting](issues/11-legacy.md) · Dependencies 10
- [07c Connect the protected pilot to GitHub](issues/12-git.md) · Dependencies 07
