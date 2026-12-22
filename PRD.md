# Biggie vs Tupac

Approved launch scope · Intended domain `biggievstupac.com`

One permanent worldwide poll asks which artist visitors prefer. The tally never resets. Visitors choose a side, compare their vote with others and invite friends to participate. See the [glossary](GLOSSARY.md) and [delivery plan](.scratch/biggie-vs-tupac/map.md).

## First visit

Lead with **WHO YOU GOT?** and **Two legends. One vote.** Show the global vote count, including zero. Keep the split, leader and statistics private until the visitor has voted, including on direct API requests and shared links.

| Left | Right |
| --- | --- |
| TUPAC · WEST COAST | BIGGIE · EAST COAST |
| Deep red #C9282D | Royal blue #2455C4 |

Give both artists equal space and prominence. Keep both faces and vote controls visible side by side on mobile without scrolling at default text size. Preserve access at zoom. Use licensed monochrome portraits, a central distressed VS mark, oversized condensed lettering, subtle grain, warm off-white text and a dark background. Carry the 1990s hip-hop magazine style into charts. Use accents sparingly and avoid gang imagery or glorifying violence.

## From pick to vote

1. Make each panel a single accessible target with a visible Vote affordance and distinct hover and focus states.
2. Show “You picked Tupac.” or the Biggie equivalent inline. Offer **Confirm vote** and **Go back**. Going back leaves no vote.
3. Confirm once through the server. Prevent double submissions. On uncertain network outcomes recover the recorded vote before offering a retry. Never display success for a rejected vote.
4. Emphasize the pick, count up percentages and move the divider over roughly one second. Keep both portraits and labels readable even at 100–0. Skip animation for reduced motion.
5. Returning voters go directly to results. Refresh every 15–30 seconds while visible. Retain the last good results during interruptions and indicate stale data.

A vote is final. Use a long-lived signed HttpOnly cookie, database uniqueness, managed Turnstile and temporary rate limits. Allow separate browsers on shared networks. Clearing cookies or switching browsers can defeat recognition. Explain this limitation publicly.

## Results

Show both exact counts, one-decimal percentages, total, YOUR PICK, leader and winning margin. Use counts to decide the leader even at 50.0% each. For equal counts show DEAD EVEN without highlighting a leader. Mark totals below 100 as Early results. Offer Share and Explore stats below the portraits.

Unlock these sections on the same page after voting.

- Interactive US state and world country maps, ranked most active locations and personalized comparisons with the voter’s approximate region. Provide equivalent accessible tables. Avoid majority claims for ties.
- Require 10 votes per geographic group before revealing its breakdown anywhere. Label smaller samples “Insufficient data”. Distinguish missing location from a known region. Count every vote globally.
- Compare pooled vote shares for each coast using bars. Explain the grouping beside the chart. West includes CA, OR and WA. East includes ME, NH, MA, RI, CT, NY, NJ, DE, MD, VA, NC, SC, GA and FL. Other US locations still count nationally and globally.
- Plot cumulative shares over all time by default. Offer 24 hours, 7 days, 30 days and one year. Carry earlier votes into the starting balance. Leave periods before the first vote empty.

## Sharing and public content

Provide native sharing, copy link and social platform shortcuts. Example copy is “I picked Tupac. Who you got?” Supply neutral, Tupac and Biggie social previews with no results, voter identifiers or automatic selection. Prerender public copy and metadata. Use the VS mark for favicon and mobile icons and set browser theme colors.

Include an optional short “The Rivalry” history and a discreet public footer with About, methodology, privacy, terms, photography credits, unofficial fan disclaimer and contact. Explain self-selection, duplicate prevention, approximate geography, coast definitions and thresholds without requiring a vote.

## Data and operations

Store vote ID, anonymous voter ID, artist, timestamp, approximate country and region from Cloudflare, broad device category and referral domain only. Allow unknown metadata. Never request GPS or persist raw IPs in vote records or analytics. Keep visitor analytics separate from votes.

Measure visitors including non-voters, conversion, returns, statistics exploration and share clicks. Document denominators and measurement limits. Protect a read-only dashboard with Cloudflare Access covering traffic, vote velocity, conversion, geography, referrals, suspicious activity, bots and infrastructure health.

Use React, Vite, TypeScript, Tailwind, Motion, Recharts and D3 Geo. Deploy Workers Static Assets and a Worker API with D1 and Drizzle. Use Cloudflare Web Analytics and verify coverage before relying on event metrics. Target $0 monthly infrastructure initially. Allow a move to Workers Paid at a $5 monthly baseline plus usage. Track refresh traffic and database operations separately.

## Release criteria

- GitHub pull requests get isolated Cloudflare previews. Run lint, type checks, Vitest and Playwright. Deploy passing main merges automatically with versioned migrations. Synthetic fixtures belong only in local and preview databases. Start production empty.
- Target WCAG 2.2 AA. Test keyboard, screen reader, contrast, zoom and reduced motion. Convey meaning independently of color.
- Lazy-load charts and maps. Target LCP <2.5 s, INP <200 ms, CLS <0.1, Lighthouse performance ≥95 and accessibility 100. Record lab results and verify field metrics when traffic permits.

## Exclusions

No voter accounts, vote changes, manual vote editing, other matchups, comments, ads, sponsorships, merchandise, sound, service workers, offline voting or installation prompts.
