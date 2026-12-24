# Retire legacy hosting
Status: needs-info
Type: task
Blocked by: 10

Remove PHP, Worker and D1 paths. Preserve owner Access, Turnstile, DNS, local portraits and the isolated Vercel preview. Verify retirement of PR 1 infrastructure separately.

## Answer

Removed PHP, Worker, D1 and Wrangler tooling. Kept both local portraits. Restored the ignored D1 backup locally and verified its one vote before retiring the bvt-pr-1 Worker and database. The old hostname returns 404. GitHub has zero environments after removing pr-preview. The cleanup profile was logged out and deleted.

The Access API listed zero applications with this login. Verify in Zero Trust whether a preview-only application remains before removing anything. Keep draft PR 1 until the migration branch is preserved remotely in 07c.

Lint, type checking, 11 unit, 9 PostgreSQL and 16 browser tests passed. All 14 anonymous Vercel preview checks redirected to authentication.
