import { site } from './share'
import { coasts } from './stats'

export function PublicInfo() {
  return <div className="public-info" role="contentinfo">
    <details>
      <summary>The Rivalry</summary>
      <p>Before the diss tracks, they were friends. Tupac Shakur and Christopher Wallace, better known as The Notorious B.I.G., met in the early 1990s. Their falling-out became part of a much wider rivalry between East Coast and West Coast hip-hop.</p>
      <p>Listen to Tupac’s “Dear Mama” and Biggie’s “Juicy” back to back. Both look back on hard times. Tupac addresses his mother directly, while Biggie tells a story of growing up in Brooklyn and making it in music. Which voice do you keep coming back to?</p>
      <p>Read more in <a href="https://www.biography.com/musicians/a73939849/biggie-tupac-rivalry">Biography’s account of their friendship</a> and the <a href="https://rockhall.com/inductees/tupac-shakur/">Rock &amp; Roll Hall of Fame’s Tupac profile</a>.</p>
    </details>
    <details>
      <summary>About</summary>
      <p>One worldwide poll, open indefinitely. Pick the artist you prefer. After confirming, you can see the global tally, explore voting trends and share your pick.</p>
    </details>
    <details>
      <summary>Methodology</summary>
      <p>Anyone who visits can participate. These results reflect people who chose to vote and may differ from the views of hip-hop fans as a whole.</p>
      <p>Each signed browser identifier can record one permanent vote. A shared browser may represent several people. Clearing cookies or changing devices can allow a second vote. Turnstile and temporary network limits help discourage automation.</p>
      <p>Exact counts decide the leader. Percentages round to one decimal place. The first 99 votes are marked as early results. Trend lines include prior votes in each starting balance.</p>
      <p>Network location is approximate. A VPN or mobile network may place you elsewhere. Unknown locations still count globally. We display a geographic split only when that group reaches 10 votes.</p>
      <p>We pool votes by state for the coast comparison. The West includes {coasts.West.join(', ')}. The East includes {coasts.East.join(', ')}. Other states count in US and global totals.</p>
    </details>
    <details>
      <summary>Privacy</summary>
      <p>A first-party cookie called voter identifies this browser for up to 400 days. Clearing it removes browser recognition. The recorded vote remains in the poll.</p>
      <p>We store the anonymous identifier, vote ID, pick, time, approximate country and region when available, device category and referring domain. We keep these records for the life of the poll to calculate and rebuild results.</p>
      <p>Vercel processes network information to serve the site and estimate location. Cloudflare Turnstile helps limit automated voting. Vote records exclude raw IP addresses. See <a href="https://www.cloudflare.com/privacypolicy/">Cloudflare’s privacy policy</a>.</p>
      <p>When reporting is enabled, we count ballot and results loads, confirmations, stats opens, share clicks and voting checks. These counters exclude your pick, browser identifier and location. Reloading can count again.</p>
      <p>Sharing reveals your pick in the link. Anyone who receives it can see that choice. The link contains no voter identifier.</p>
    </details>
    <details>
      <summary>Terms of use</summary>
      <p>Vote once for your own preference. Please do not automate votes, bypass limits or interfere with the poll. Results are for entertainment and may change as more votes arrive.</p>
    </details>
    <details>
      <summary>Photography credits</summary>
      <p>The public edition uses original typography. The development preview uses archival portraits from the original site. Photographer credits and publication permissions are pending.</p>
    </details>
    <p>Unofficial fan project. No affiliation with either artist’s estate.</p>
    <a href={site}>Contact · biggievstupac.com</a>
  </div>
}
