import { useState } from 'react'
import { ranges, type Stats, type RangeName } from './stats'
import { LineChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

export default function Trends({ series }: Pick<Stats, 'series'>) {
  const [range, change] = useState<RangeName>('All time')
  const format = (seconds: number) => new Date(seconds * 1000).toISOString().slice(0,16).replace('T',' ')
  const data = series[range].map(({ time, tupac, biggie }) => ({
    time,
    Tupac: +(100*tupac/(tupac+biggie)).toFixed(1),
    Biggie: +(100*biggie/(tupac+biggie)).toFixed(1),
  }))
  const end = data.at(-1)?.time ?? 0
  const start = ranges[range] ? end - ranges[range] * 3600 : data[0]?.time ?? end
  return <section>
    <h3>Vote share over time</h3>
    <p className="key"><b>Tupac</b> · <b>Biggie</b> · Cumulative share in UTC</p>
    <div className="ranges">{(Object.keys(ranges) as RangeName[]).map(r =>
      <button key={r} aria-pressed={r === range} onClick={() => change(r)}>{r}</button>)}</div>
    <ResponsiveContainer width="100%" height={260}>
      <LineChart data={data} margin={{ left: 0, right: 24, top: 16 }}>
        <XAxis dataKey="time" type="number" domain={[start, end]} minTickGap={40} tick={{ fontSize: 11, fill: '#ccc' }}
          tickFormatter={t => range === '24 hours' ? format(t).slice(11) : format(t).slice(5,10)} />
        <YAxis width={45} domain={[0,100]} unit="%" tick={{ fontSize: 12, fill: '#ccc' }} />
        <Tooltip labelFormatter={t => format(Number(t))} contentStyle={{ background: '#161616' }} />
        <Line dataKey="Tupac" stroke="#ff666b" strokeWidth={3} dot={data.length === 1} isAnimationActive={false} unit="%" />
        <Line dataKey="Biggie" stroke="#82adff" strokeWidth={3} strokeDasharray="6 4" dot={data.length === 1} isAnimationActive={false} unit="%" />
      </LineChart>
    </ResponsiveContainer>
    <details><summary>View trend table</summary>
      <table><thead><tr><th>UTC</th><th>Tupac</th><th>Biggie</th></tr></thead>
        <tbody>{data.map((d,i) => <tr key={i}><th>{format(d.time)}</th><td>{d.Tupac.toFixed(1)}%</td><td>{d.Biggie.toFixed(1)}%</td></tr>)}</tbody>
      </table>
    </details>
  </section>
}
