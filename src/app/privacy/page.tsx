export const metadata = { title: 'Privacy — Biggie vs Tupac' }

export default function Privacy() {
  return <article className="privacy">
    <a href="/">← Back to the poll</a>
    <h1>Privacy</h1>
    <p>This fan poll is operated from Rhode Island, USA. Vercel hosts the site and Neon stores the poll data.</p>
    <p>When you click Confirm vote, we set a first-party cookie called voter for up to 365 days. It lets us recognize this browser, recover your vote if the connection drops and limit repeat votes. The cookie can remain if submission fails. We don’t set it just for browsing or choosing an artist.</p>
    <p>You can clear the cookie in your browser settings. Clearing it or letting it expire removes access to your results on this browser. Your recorded vote stays in the poll.</p>
    <p>We store the random browser identifier, vote ID, pick, time, approximate country and region when available, device category and referring domain. We keep these records for the life of the poll to calculate and rebuild results.</p>
    <p>Vercel processes network information to serve the site and estimate location. Choosing an artist loads Cloudflare Turnstile to check for automated voting. We temporarily use a coded network identifier to limit requests. Vote records exclude raw IP addresses. See <a href="https://www.cloudflare.com/privacypolicy/">Cloudflare’s privacy policy</a>.</p>
    <p>When reporting is enabled, we use aggregate counters without analytics cookies. We count ballot and results loads, confirmations, stats opens, share clicks and voting checks. These counters exclude your pick, browser identifier and location. Reloads count again. We distinguish ballots from returning voters using the results already shown by the poll. We report the last 24 hours and remove counters older than 25 hours when new events arrive.</p>
    <p>Sharing reveals your pick in the link. Anyone who receives it can see that choice. The link contains no voter identifier.</p>
  </article>
}
