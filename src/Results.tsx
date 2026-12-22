import { measure } from './events'
import { Share } from './SharePick'
import { lazy, Suspense, useEffect, useState } from 'react'
import { summarize, type Counts } from './summary'

const Explore = lazy(() => import('./Explore'))

function useResults() {
  const [counts, setCounts] = useState<Counts>()
  const [error, setError] = useState('')
  useEffect(() => {
    let timer: number
    let pending: AbortController | undefined
    function stop() {
      clearTimeout(timer)
      pending?.abort()
    }
    async function update() {
      stop()
      if (document.hidden) return
      const controller = new AbortController()
      pending = controller
      try {
        const response = await fetch('/api/results', {
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(10000)]),
        })
        if (controller.signal.aborted) return
        if (response.status === 403) {
          setCounts(undefined)
          setError('Voter session expired. Reload to continue.')
          return
        }
        if (!response.ok) throw Error()
        const data = await response.json() as Counts
        if (![data.tupac, data.biggie].every(n => Number.isSafeInteger(n) && n >= 0)) throw Error()
        if (controller.signal.aborted) return
        setCounts(data)
        measure('results')
        setError('')
      } catch {
        if (!controller.signal.aborted) setError('Results unavailable. Retrying automatically.')
      }
      if (!controller.signal.aborted) timer = window.setTimeout(update, 20000)
    }
    document.addEventListener('visibilitychange', update)
    void update()
    return () => {
      stop()
      document.removeEventListener('visibilitychange', update)
    }
  }, [])
  return { counts, error }
}

function useReveal(ready: boolean, animate: boolean) {
  const [progress, setProgress] = useState(() =>
    animate && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1)
  useEffect(() => {
    if (!ready || !animate || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      if (ready) setProgress(1)
      return
    }
    const start = performance.now()
    let frame: number
    function tick(now: number) {
      const t = Math.min(1, Math.max(0, (now - start) / 950))
      setProgress(1 - (1 - t) ** 3)
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [ready, animate])
  return progress
}

export function Results({ vote, animate }: { vote: string; animate: boolean }) {
  const [expanded, setExpanded] = useState(false)
  const { counts, error } = useResults()
  useEffect(() => {
    if (expanded) document.getElementById('stats')?.focus()
  }, [expanded])
  const progress = useReveal(!!counts, animate)
  const summary = counts && summarize(counts)
  return <>
    <div className="match results">
      {(['tupac', 'biggie'] as const).map(artist => {
        const west = artist === 'tupac'
        const share = summary ? (west ? summary.share : 1 - summary.share) : 0
        return <section key={artist} className={'panel ' + (west ? 'West' : 'East')}>
          <div className="score">
            <div className="badge">{vote === artist && <span>✓ Your pick</span>}</div>
            <h2>{west ? 'Tupac' : 'Biggie'}</h2>
            {counts && <>
              <strong aria-label={(share * 100).toFixed(1) + '%'}>
                {(share * 100 * progress).toFixed(1)}%
              </strong>
              <p>{counts[artist].toLocaleString('en-US')} {counts[artist] === 1 ? 'vote' : 'votes'}</p>
            </>}
          </div>
        </section>
      })}
      <span className="versus" aria-hidden="true">VS</span>
      {summary && <div className="split" aria-hidden="true">
        <div style={{ width: (50 + (summary.share * 100 - 50) * progress) + '%' }} />
      </div>}
    </div>
    <footer className="summary">
      <span className="visually-hidden" role="status">Vote recorded for {vote === 'biggie' ? 'Biggie' : 'Tupac'}.</span>
      {summary ? <>
        <p>{summary.headline}</p>
        {summary.total.toLocaleString('en-US')} total {summary.total === 1 ? 'vote' : 'votes'}
        {summary.early && <span> · Early results</span>}
      </> : !error && 'Loading results…'}
      {error && <div role="alert">{counts ? 'Showing last known results. Retrying automatically.' : error}</div>}
      {counts && <Share vote={vote} />}
      {counts && <button className="explore" aria-expanded={expanded} aria-controls="stats"
        onClick={() => setExpanded(!expanded)}>{expanded ? 'Hide stats ↑' : 'Explore stats ↓'}</button>}
    </footer>
    {counts && expanded && <div className="stats-area" id="stats" tabIndex={-1}>
      <Suspense fallback={<p>Loading statistics…</p>}><Explore vote={vote} /></Suspense>
    </div>}
  </>
}
