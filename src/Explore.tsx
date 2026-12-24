import { measure } from './events'
import { lazy, Suspense, useEffect, useState } from 'react'
import { geoEqualEarth, geoPath } from 'd3-geo'
import { feature } from 'topojson-client'
import type { GeometryCollection, Topology } from 'topojson-specification'
import us from 'us-atlas/states-albers-10m.json'
import world from 'world-atlas/countries-110m.json'
import codes from 'i18n-iso-countries/codes.json'
import mapLicense from './map-license.json'
import { coasts, type Stats, type Group } from './stats'
import './stats.css'

const postal = 'AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY'.split(' ')
const states = feature(us as unknown as Topology, us.objects.states as unknown as GeometryCollection)
const countries = feature(world as unknown as Topology, world.objects.countries as unknown as GeometryCollection)
const stateCodes = states.features.map(f => String(f.id)).sort()
const worldPath = geoPath(geoEqualEarth().fitExtent([[4,4],[956,490]], countries))
const statePath = geoPath()
const shapes = [states, countries].map((collection, index) =>
  collection.features.map(f => ({
    name: String((f.properties as {name: string}).name),
    code: index ? codes.find(row => row[2] === f.id)?.[0] : 'US-' + postal[stateCodes.indexOf(String(f.id))],
    path: (index ? worldPath : statePath)(f) ?? '',
  })))
const names = new Map(shapes.flat().map(s => [s.code, s.name]))
const countryNames = new Intl.DisplayNames('en', { type: 'region' })
function label(code: string) {
  return names.get(code) ?? (/^[A-Z]{2}$/.test(code) ? countryNames.of(code) : code) ?? code
}

function description(group?: Group) {
  if (!group?.split) return 'Insufficient data'
  const { tupac, biggie } = group.split
  return (tupac === biggie ? 'Tie · ' : '') + 'Tupac ' + (100*tupac/group.total).toFixed(1) + '% · Biggie ' + (100*biggie/group.total).toFixed(1) + '%'
}

function Atlas({ groups, world }: { groups: Group[]; world: boolean }) {
  const rows = groups.filter(g => world ? g.location.length === 2 : g.location.startsWith('US-'))
  const [selected, select] = useState('')
  const current = selected || rows[0]?.location || ''
  const byCode = new Map(rows.map(g => [g.location, g]))
  const active = byCode.get(current)
  return <section>
    <h3>{world ? 'Around the world' : 'Across the US'}</h3>
    <p className="key"><b>Tupac</b> · <b>Biggie</b> · White tie · Gray insufficient</p>
    {rows.length > 0 && <p className="top">Most votes · {rows.slice(0,3).map(g => label(g.location) + ' (' + g.total + ')').join(' · ')}</p>}
    <svg viewBox={world ? '0 0 960 500' : '-60 0 1024 620'} aria-hidden="true">
      {shapes[world ? 1 : 0].map(({ code, name, path }) => {
        const id = code || name
        const g = byCode.get(id)
        const split = g?.split
        const color = !split ? '#474748' : split.tupac === split.biggie ? '#eee' :
          split.tupac > split.biggie ? '#ce3338' : '#3669db'
        return <path key={name} d={path} fill={color} stroke={id === current ? '#ffdc72' : '#151515'}
          strokeWidth={id === current ? 3 : 1} onClick={() => select(id)} onPointerEnter={() => select(id)}>
          <title>{name}</title>
        </path>
      })}
    </svg>
    <p aria-live="polite">{current && <strong>{label(current)} · {active?.total ?? 0} votes </strong>}{description(active)}</p>
    <details>
      <summary>Most active {world ? 'countries' : 'states'} · Full ranking</summary>
      <table><thead><tr><th>Location</th><th>Votes</th><th>Share</th></tr></thead>
        <tbody>{rows.map(g => <tr key={g.location}>
          <th><button onClick={() => select(g.location)}>{label(g.location)}</button></th>
          <td>{g.total}</td><td>{description(g)}</td>
        </tr>)}</tbody>
      </table>
    </details>
  </section>
}

const Trends = lazy(() => import('./Trends'))

export default function Explore({ vote }: { vote: string }) {
  const [data, setData] = useState<Stats>()
  const [failed, fail] = useState(false)
  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/stats', { signal: controller.signal }).then(async response => {
      if (!response.ok) throw Error()
      setData(await response.json() as Stats)
    }).catch(() => fail(true))
    return () => controller.abort()
  }, [])
  useEffect(() => {
    if (data) measure('explore')
  }, [data])
  if (!data) return <p role="status">{failed ? 'Could not load statistics. Close and reopen to retry.' : 'Loading statistics…'}</p>
  const local = data.groups.find(g => g.location === data.local)
  return <article className="stats">
    <h2>How the world voted</h2>
    <p>Breakdowns start at 10 votes per location. {data.unknown} votes without a known country count in the global tally.</p>
    <details className="method">
      <summary>How it works</summary>
      <p>This is a voluntary fan poll. Each browser cookie allows one permanent vote. Clearing cookies or switching devices can let someone vote again.</p>
      <p>Exact counts decide the leader. Percentages are rounded to one decimal place. The first 99 votes count as early results.</p>
      <p>Locations are approximate. A VPN or mobile network can change where your vote appears. We show the split for a location only after 10 votes.</p>
      <p>The West Coast includes {coasts.West.join(', ')}. The East Coast includes {coasts.East.join(', ')}. All other states still count toward US and global totals.</p>
      <p>Each point on the trend chart includes all votes cast up to that time.</p>
    </details>
    <p className="local">{local ? 'You picked ' + (vote === 'biggie' ? 'Biggie' : 'Tupac') + '. ' + label(local.location) + ' · ' + description(local) : 'Your location is unknown.'}</p>
    <Atlas groups={data.groups} world={false} />
    <Atlas groups={data.groups} world />
    <section><h3>Coast vs coast</h3>
      <p>Each coast pools all votes from the listed states. Other states still count nationally and globally.</p>
      {Object.entries(coasts).map(([coast, states]) => {
        const g = data.groups.find(row => row.location === coast)!
        return <div className="coast-row" key={coast}>
          <h4>{coast} Coast · {g.total} votes</h4>
          {g.split && <div className="pool"><div style={{ width: 100*g.split.tupac/g.total + '%' }} /></div>}
          <p>{description(g)}</p><small>{states.join(', ')}</small>
        </div>
      })}
    </section>
    <Suspense fallback={<p>Loading trends…</p>}><Trends series={data.series} /></Suspense>
    <small>Map data from US Atlas and World Atlas · Natural Earth and US Census Bureau</small>
  <details><summary>Map license</summary><p>{mapLicense}</p></details>
  </article>
}
