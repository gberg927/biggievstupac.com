# Owner reporting

## Local review

Run `npm run preview:admin` and open http://127.0.0.1:8795. The demo serves fixed sample values on loopback. It cannot query any database. The Worker has no local owner bypass. The owner address belongs in the ignored .dev.vars file and in the eventual Worker secret store.

Run `npm run ci` for the signed-token tests, query-only SQLite checks and browser tests. The test suite mocks the Access key endpoint and Analytics Engine responses. The isolated browser database lives under .wrangler/tests, separate from .wrangler/preview and .wrangler/state.

## Account and preview setup still required

1. Grant the GitHub integration access only to the intended repository. Use a protected deployment environment with separate preview credentials. The check job runs without deployment secrets. The preview job is opt-in and must use a protected GitHub environment.
2. Provision a distinct Worker and empty D1 database per trusted PR. Bind DB to that database and run migrations there before publishing dist. Never publish .preview or supply production bindings to a preview. Use separate Turnstile keys and cookie secrets. Do not set LOCAL_PREVIEW remotely.
3. Restrict preview hosts with Cloudflare Access. Both admin routes must deny even a signed production token on every preview origin. Verify that a preview vote changes only its own tally. Remove the temporary database and Worker when the PR closes. Gate the main deployment on launch approval.
4. For the production hostname biggievstupac.com protect /admin, /admin/ and /api/admin with a single Access application allowing only the designated owner. Configure ACCESS_TEAM with the team slug, ACCESS_AUD with the application audience and OWNER_EMAIL as a secret. The Worker checks the exact HTTPS origin, [signed Access assertion](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/), expiration, issuer, audience and email before any report query. Disable alternate Worker URLs for production. Bypass caching on both routes.
5. Test with the owner and with an unrelated identity through the actual Access login. Verify direct API rejection, no-store headers, no mutation controls and a 405 for authenticated POSTs. Revoke access at both the Access policy and owner setting when the owner changes.

## Optional metrics

Use Cloudflare Web Analytics separately for visits and performance. Review its path collection for the personalized share pages before turning it on. The report links to Cloudflare for this data. It counts document loads, including abandoned ballots, independently of the Web Analytics beacon.

To enable engagement collection in a deployment configuration, add the following Analytics Engine binding and append the limiter alongside VOTE_LIMIT. Use a distinct namespace ID for each environment. Keep preview datasets separate from production and never assign production read credentials to previews.

```json
{
  "analytics_engine_datasets": [
    { "binding": "EVENTS", "dataset": "poll_engagement" }
  ],
  "ratelimits": [
    { "name": "VOTE_LIMIT", "namespace_id": "1001", "simple": { "limit": 30, "period": 60 } },
    { "name": "EVENT_LIMIT", "namespace_id": "1002", "simple": { "limit": 120, "period": 60 } }
  ]
}
```

Set ANALYTICS_ACCOUNT to the production account ID and ANALYTICS_TOKEN to a server-only token with Account Analytics Read for that account. The [Analytics Engine SQL API](https://developers.cloudflare.com/analytics/analytics-engine/sql-api/) query uses weighted counts. Report reads are on demand. Missing bindings or failed reads leave engagement unavailable. D1 totals remain usable.

Each browser milestone sends one fixed code per document without credentials or referrer. Network throttling is temporary. Keep request headers and IPs out of logs and datasets. Rate-limit and challenge failures are signals, not confirmed bots. See [metric definitions and sampling limits](../.scratch/biggie-vs-tupac/issues/11-metrics.md). Check the preview events and request budget before enabling production.

## Protected pull request workflow

The preview job runs only for same-repository pull requests after checks pass and the repository variable `PR_PREVIEWS` equals `enabled`. Leave it unset until a reviewer-protected `pr-preview` environment exists. Review the exact commit and its workflow before approving a job with secrets. Never grant pull request code production permissions. Prefer a dedicated preview account to isolate account-wide D1 and Worker write access.

Set these environment secrets separately from the production application.

- `CLOUDFLARE_ACCOUNT_ID` and a scoped `CLOUDFLARE_API_TOKEN` for Workers Scripts Edit and D1 Edit in the preview account only.
- `PREVIEW_ACCESS_TEAM`, the team slug, `PREVIEW_ACCESS_AUD`, the preview application audience, and `PREVIEW_OWNER_EMAIL`, the allowed owner. Configure an owner-only Access application covering the intended preview hostnames. Do not cover unrelated Workers. Use a separate application audience from production.
- `PREVIEW_SITE_KEY` and `PREVIEW_TURNSTILE_SECRET` for a preview Turnstile widget allowing those hostnames. Set `PREVIEW_COOKIE_KEY` to independent random secret material. Each PR derives a different signing key.

Run `npm run build` and `npx tsx scripts/deploy-preview.ts 123 plan` for a non-publishing bundle check. The deploy job provisions or reuses only the exact D1 name `bvt-pr-123`, applies migrations and publishes the matching Worker at `bvt-pr-123.<subdomain>.workers.dev`. The preview entry point checks Access before forwarding any static file or API request. Admin routes are always denied there. No production domain routes, fixtures or production analytics bindings are included. The job checks anonymous denial after deployment. Verify the owner's login and vote isolation separately. On PR close, retire the matching preview Worker and database after confirming the exact names.

The deployment check requires the exact HTTPS Cloudflare Access login redirect for all nine public, API and admin paths. Only a temporary 404 during route propagation is retried. A public response, an unrelated redirect or a bare 403 fails the check. Before adding another PR, include its exact hostname in the protected Access application and preview Turnstile widget. Review each deployment before releasing the environment secrets. Renew the scoped deployment token before its 30-day expiry.
