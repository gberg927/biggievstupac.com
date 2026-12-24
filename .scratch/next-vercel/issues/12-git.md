# Connect the protected pilot to GitHub
Status: resolved
Type: task
Blocked by: 07

Preserve the migration branch remotely before retiring draft PR 1. Verify automatic previews, authenticated access and the unchanged Production placeholder.

## Comments

Verified f6382d3 on GitHub and closed draft PR 1 without merging or deleting rebuild. The project-level ignored build command allows only Preview builds on migration/next-vercel. Keep fork protection enabled and check that the production placeholder deployment ID stays unchanged.

## Answer

Connected the existing preview project to GitHub. All five sensitive Preview variables are scoped to migration/next-vercel. Push 51d47b7 triggered a successful GitHub Actions run and a separate Ready Vercel build. Assigned the voting hostname to the branch and verified it resolved to that deployment. All 14 paths on each of the deployment, branch and voting hosts redirected anonymous requests to Vercel authentication. The original Production deployment still serves 404. No fresh signed-in voting test was performed during this integration.
