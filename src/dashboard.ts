import type { GroupTotal, Report } from './reporting'

const format = (value: number) => value.toLocaleString('en-US')
const escape = (value: string) => value.replaceAll('&', '&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')

export function rate(n: number, d: number) {
  if (n > d) return 'Check counts'
  return d ? (100*n/d).toFixed(1) + '%' : '—'
}

function ranked(rows: GroupTotal[]) {
  if (!rows.length) return '<p>No votes in this period.</p>'
  return rows.map(({ label, total }) =>
    '<div class="row"><span>' + escape(label === '?' ? 'Unknown' : label) +
    '</span><b>' + format(total) + '</b></div>').join('')
}

export function dashboard(data: Report, demo = false) {
  const e = data.events
  const loads = (e?.ballot ?? 0) + (e?.return ?? 0)
  function metric(label: string, value: number | undefined, base?: number) {
    const n = value ?? 0
    const score = !e ? '—' : base === undefined ? format(n) : rate(n, base)
    return '<div class="row"><span>' + label + (e && base !== undefined ?
      '<small>' + format(n) + ' / ' + format(base) + '</small>' : '') + '</span><b>' + score + '</b></div>'
  }
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Poll report · Biggie vs Tupac</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#101010;color:#f6f2e9;font:16px/1.5 system-ui,sans-serif}
main{max-width:1100px;margin:auto;padding:clamp(20px,5vw,64px)}
header,.row{display:flex;align-items:center;justify-content:space-between;gap:12px}
header{border-top:6px solid;border-image:linear-gradient(90deg,#c9282d 50%,#2455c4 50%) 1;padding-top:18px;flex-wrap:wrap}
header,strong,h2{font-weight:900;letter-spacing:-.04em}header{letter-spacing:.06em;text-transform:uppercase}
a{color:inherit}h1{font-size:clamp(40px,7vw,76px);letter-spacing:-.06em;line-height:1;margin:36px 0 12px}
h2{margin:0 0 10px;font-size:23px}p,small{color:#bbb;font-size:14px;margin:6px 0}small{display:block}
section{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin:22px 0}
article{background:#1c1c1c;padding:22px;min-width:0;border:1px solid #303030}
.row{border-top:1px solid #393939;margin-top:12px;padding-top:12px;font-variant-numeric:tabular-nums}
.row span{overflow-wrap:anywhere}b{white-space:nowrap}strong{font-size:40px;display:block}
.totals{grid-template-columns:repeat(3,1fr)}.totals article{border-top:3px solid #608dff}
.totals article:first-child{border-color:#ff5555}
@media(max-width:650px){section,.totals{grid-template-columns:1fr}.totals article{display:flex;align-items:center;justify-content:space-between;padding:12px}strong{font-size:28px}}
</style></head><body><main>
<header>Biggie vs Tupac <span>${demo ? 'Sample data' : 'Owner · Read only'}</span><a href="">Refresh</a></header>
<h1>Poll report</h1><p>${escape(data.generated.replace('T',' ').slice(0,19))} UTC · Rolling 24 hours unless marked</p>
<section class="totals"><article>All votes<strong>${format(data.total)}</strong></article>
<article>Past 24 hours<strong>${format(data.recent)}</strong></article>
<article>Past hour<strong>${format(data.hour)}</strong></article></section>
<section><article><h2>Engagement</h2><p>${e ? 'Estimated per page load. Reloads count again.' : 'Analytics unavailable.'}</p>
${metric('Initial loads',loads)}${metric('Eligible ballots',e?.ballot)}
${metric('Ballot conversion',e?.confirmed,e?.ballot ?? 0)}${metric('Already voted',e?.return,loads)}
${metric('Explored stats',e?.explore,e?.results ?? 0)}${metric('Share intent',e?.share,e?.results ?? 0)}
<p>Stats and share rates use results loads. A share click cannot confirm delivery.</p></article>
<article><h2>Vote checks</h2><p>Requests flagged during voting. Counts can include legitimate retries.</p>
${metric('Rate limited',e?.limited)}${metric('Failed bot checks',e?.challenge_failed)}${metric('Repeat submissions',e?.repeat)}
<h2 style="margin-top:28px">Service checks</h2>
<div class="row">Worker and D1<b>${demo ? 'Sample' : 'Responding'}</b></div>
<div class="row">Analytics Engine<b>${demo ? 'Sample' : e ? 'Responding' : 'Unavailable'}</b></div>
<p><a href="https://dash.cloudflare.com/">Open Cloudflare for traffic, performance and usage</a></p></article>
<article><h2>Countries · All time</h2><p>Top locations by votes</p>${ranked(data.countries)}</article>
<article><h2>Voter referrals</h2><p>Top referring domains by votes</p>${ranked(data.sources)}</article></section>
<p>— indicates missing data or no eligible loads. Sampling and delivery delays can make counts inconsistent.</p>
</main></body></html>`
}
