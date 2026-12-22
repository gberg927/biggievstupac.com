# Verify private hosting and cost

Status: resolved
Type: research
Blocked by: none

## Acceptance criteria

Confirm plan eligibility, owner-only access for every preview URL and asset, isolated preview databases, Turnstile hostname support and a trusted client IP source. Estimate compute and egress for intermittent and continuous 20-second polling. Record costs, limits and a go/no-go decision before provisioning.

[Plan](../map.md)

## Comments

## Answer

**Go for local migration and a limited private pilot. Hold production.** The owner confirmed personal use without monetization or business use, consistent with [Vercel Hobby](https://vercel.com/pricing). Revisit before adding ads or sponsorship. This is a documentation review. No accounts, settings or live traffic were tested.

### Private pilot

- Use a personal project with the owner as sole member. Set [Standard Protection](https://vercel.com/docs/deployment-protection) with [Vercel Authentication](https://vercel.com/docs/deployment-protection/methods-to-protect-deployments/vercel-authentication). Remove external access, share links, exceptions and bypasses. Standard excludes production domains. Avoid automatic production deployment on import. Start with preview-only deployments and check the production alias remains empty. Keep the current Access preview until verified.
- Before using real credentials, test an inert build from anonymous and unrelated signed-in sessions against every deployment URL, branch alias and custom alias. Request HTML, JS, CSS, images, share PNGs and API endpoints directly. Require zero protected content, including after owner cache warmup. Confirm owner access and separate admin denial. Stop if any URL leaks.
- Use a separate Neon preview project with only synthetic data. [Preview branching](https://neon.com/docs/guides/vercel-managed-integration) copies parent data and reuses the branch per Git branch. Assign distinct branches to concurrent PRs, scope pooled credentials to previews, and fail closed on missing configuration. Verify a sentinel vote stays isolated, then clean up closed branches.
- Register the exact stable preview alias with a separate [Turnstile widget](https://developers.cloudflare.com/turnstile/additional-configuration/hostname-management/). No wildcard or shared parent domain. Only allow voting on approved origins. Verify hostname and vote action server-side, and test rejection on another alias.
- Route directly to Vercel with DNS-only records. Use [x-vercel-forwarded-for](https://vercel.com/docs/headers/request-headers) from Vercel ingress for the shared limiter. Reject missing or ambiguous IPs. Check forged headers cannot alter the key. Reassess before enabling any upstream proxy.

### Monthly polling model

[Neon Free](https://neon.com/pricing) includes 100 CU-hours per project, 1 GB storage and 5 GB egress. [Hobby limits](https://vercel.com/docs/plans/hobby) include 1M function invocations, 1M CDN requests and 100 GB fast data transfer. Both plans start at $0. Rate limiter and analytics costs remain open.

Assume 30 days, one visible results tab, 180 polls/hour, one function invocation per poll and 0.25 CU while awake. Each poll reads voter eligibility and counters. Model 2 KiB total database egress per poll across both queries as an illustrative assumption. Measure actual protocol traffic during pilot.

| Activity | Polls | CU-hours | DB egress |
| --- | ---: | ---: | ---: |
| One 2-hour session daily plus 5 minutes idle before sleep | 10,800 | 15.63 | 22 MB |
| Continuous | 129,600 | 180 | 265 MB |

Concurrent viewers multiply requests and egress. Compute depends on overlapping uptime and database load. Eight continuous tabs exceed 1M monthly invocations. Other API calls, assets, preview branches and scale-ups consume additional quota. At Launch pricing of $0.106/CU-hour, 180 CU-hours cost about $19.08 for compute alone. Free capacity lasts 400 awake hours at minimum size. Monitor usage and test reduced polling after inactivity before launch. Keep voter checks private even if aggregate counts are cached.
