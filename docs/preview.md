# Private preview

The pilot uses a dedicated Vercel Hobby project with a single owner and Standard Protection (Vercel Authentication). The GitHub integration builds previews from `migration/next-vercel` only. The project’s ignored build command skips Production and other branches. All five sensitive settings are scoped to that preview branch. Its Production target is an empty 404 response. Keep that placeholder in place. Never promote this preview or attach the live domain.

The poll runs on the stable preview alias. Only that hostname is registered with the preview Turnstile widget. Use the alias for voting. Generated deployment URLs require authentication too, but the app rejects votes outside POLL_ORIGIN.

## Updating the pilot

1. Run `npm run ci` with Docker and Chromium. Push the migration branch to GitHub. GitHub Actions and Vercel run independently, so verify both results for the same commit.
2. Confirm the intended team and project, sole membership, Vercel Authentication and zero exceptions or bypasses. Check the empty default domain still serves 404. Check all five settings are sensitive and Preview-only. DATABASE_URL must use the pooled endpoint for the dedicated preview branch. COOKIE_SECRET, TURNSTILE_SITE_KEY and TURNSTILE_SECRET must be preview-specific. POLL_ORIGIN must equal the HTTPS alias without a trailing slash. Never set LOCAL_PREVIEW.
3. Apply `npm run pg:migrate` from the repository using the direct connection for that branch. Keep this credential outside Vercel. A second concurrent preview needs a separate database branch and separately scoped secrets. The current project settings point to the retained pilot only. Deployments do not create new branches automatically.
4. Check the deployment commit and target in Vercel. Run `npx tsx scripts/check-preview.ts app <deployment-host> <branch-host> <alias-host>` without schemes. The voting alias is `bvt-poll-preview.vercel.app`. Verify that it points to the intended deployment before testing votes.
5. Confirm the ballot, voting, results, reload and admin denial through the alias. Compare counts in each isolated database. Remove temporary aliases, widget permissions, deployments and disposable branches after testing. Review usage before launch.

The local comparison command is `npx playwright test --config .scratch/next-vercel/capture.config.ts`. It captures synthetic data in test-results/parity, separate from the hosted database.
