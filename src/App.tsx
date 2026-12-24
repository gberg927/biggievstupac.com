'use client'

import { measure, startMeasurement } from './events'
import { PublicInfo } from './PublicInfo'
import { Results } from './Results'
import { Turnstile, type TurnstileInstance } from '@marsidev/react-turnstile'
import { useEffect, useRef, useState } from 'react'

const artists = [
  { name: 'Tupac', coast: 'West' },
  { name: 'Biggie', coast: 'East' },
]

export function App() {
  const [pick, setPick] = useState<string>()
  const [total, setTotal] = useState<number>()
  const [vote, setVote] = useState<string>()
  const [siteKey, setSiteKey] = useState<string | null>()
  const [token, setToken] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const challenge = useRef<TurnstileInstance>(null)
  const previous = useRef<string>("")
  const back = useRef<HTMLButtonElement>(null)

  async function refresh(afterSubmit = false) {
    const response = await fetch('/api/vote', { signal: AbortSignal.timeout(12000) })
    if (!response.ok) throw Error()
    const data = await response.json() as { artist: string | null; siteKey: string | null; metrics?: boolean }
    startMeasurement(data.metrics === true)
    if (!afterSubmit) measure(data.artist ? 'return' : 'ballot')
    else if (data.artist) measure('confirmed')
    setSiteKey(data.siteKey)
    if (data.artist) {
      setVote(data.artist)
      setPick(undefined)
      setError('')
    }
    if (!data.artist) void fetch('/api/total').then(r => r.json()).then(data =>
      setTotal((data as { total: number }).total)).catch(() => setTotal(undefined))
    return data.artist
  }

  useEffect(() => {
    refresh().catch(() => setError('Voting unavailable. Reload to retry.'))
  }, [])

  async function submit() {
    if (!pick || busy) return
    setBusy(true)
    setError('')
    let message = 'Could not verify your vote. Check cookies and retry.'
    try {
      const establish = async () => {
        const response = await fetch('/api/vote/session', {
          method: 'POST', signal: AbortSignal.timeout(12000),
        })
        if (!response.ok) throw Error()
      }
      // Two tabs confirming at once must share the same signed identifier.
      if (navigator.locks) await navigator.locks.request('vote-session', establish)
      else await establish()
      const response = await fetch('/api/vote', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ artist: pick.toLowerCase(), token: siteKey ? token : 'preview',
          referral: document.referrer ? new URL(document.referrer).origin : null }),
        signal: AbortSignal.timeout(12000),
      })
      if (response.status === 429) message = 'Too many attempts. Wait a minute and retry.'
    } catch {
      message = 'Connection lost. Check your vote before retrying.'
    }
    try {
      if (!await refresh(true)) {
        setError(message)
        setToken('')
        challenge.current?.reset()
      }
    } catch {
      setError('Vote status unknown. Reload to check before retrying.')
      setSiteKey(undefined)
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => {
    if (pick) back.current?.focus({ preventScroll: true })
    else if (previous.current) document.getElementById(previous.current)?.focus({ preventScroll: true })
  }, [pick])

  function cancel() {
    if (busy || siteKey === undefined) return
    setToken('')
    setError('')
    setPick(undefined)
  }

  return <><main onKeyDown={event => {
    if (event.key === 'Escape') cancel()
  }}>
    <header>
      <h1>WHO YOU GOT?</h1>
      <p>Two legends. One vote.</p>
    </header>
    {vote ? <Results vote={vote} animate={!!previous.current} /> : <>
    <div className="match">
      {artists.map(({ name, coast }) => {
        const selected = pick === name
        const label = <>
          <span className="coast">{coast} Coast</span>
          <span className="artist">{name}</span>
        </>
        return <div key={name} className={'panel ' + coast} data-muted={!!pick && !selected}>
          {selected ? <div className="confirm" role="group" aria-label={'You picked ' + name}>
            <p>You picked {name}.</p>
            <button className="action" aria-describedby="cookie-notice" disabled={busy || siteKey === undefined || (!!siteKey && !token)} onClick={submit}>{busy ? "Checking…" : "Confirm vote"}</button>
            <button className="back" disabled={busy} ref={back} onClick={cancel}>Go back</button>

          </div> : <button id={name} className="choose" disabled={!!pick || siteKey === undefined} aria-label={'Vote for ' + name}
            onClick={() => {
              previous.current = name
              setPick(name)
            }}>
            {label}
            <span className="action">Vote</span>
          </button>}
        </div>
      })}
      <span className="versus" aria-hidden="true">VS</span>
    </div>
    {pick && <p id="cookie-notice">
      Confirming sets a cookie for 365 days to remember your vote and help prevent repeat voting.{' '}
      <a href="/privacy" target="_blank" rel="noopener noreferrer">Privacy</a>
    </p>}
    {pick && siteKey && <Turnstile ref={challenge} siteKey={siteKey}
      options={{ action: 'vote', appearance: 'interaction-only' }}
      onSuccess={setToken} onExpire={() => setToken('')}
      onError={() => { setToken(''); setError('Verification failed. Please reload.') }} />}
    {error && <p role="alert">{error}</p>}
    <footer>{total === undefined ? 'Biggie vs Tupac' :
      total.toLocaleString('en-US') + (total === 1 ? ' vote cast' : ' votes cast')}</footer>
    </>}
  </main><PublicInfo /></>
}
