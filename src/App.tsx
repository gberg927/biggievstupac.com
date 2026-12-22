import { useEffect, useRef, useState } from 'react'

const artists = [
  { name: 'Tupac', coast: 'West' },
  { name: 'Biggie', coast: 'East' },
]

export function App() {
  const [pick, setPick] = useState<string>()
  const [total, setTotal] = useState<number>()
  const [preview, setPreview] = useState(false)
  const previous = useRef<string>("")
  const back = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    fetch('/api/total').then(response => response.json())
      .then(data => {        if (data && typeof data === 'object' && 'total' in data && typeof data.total === 'number') {          setTotal(data.total)        }      }).catch(() => setTotal(undefined))
  }, [])

  useEffect(() => {
    if (pick) back.current?.focus({ preventScroll: true })
    else if (previous.current) document.getElementById(previous.current)?.focus({ preventScroll: true })
  }, [pick])

  function cancel() {
    setPreview(false)
    setPick(undefined)
  }

  return <main onKeyDown={event => {
    if (event.key === 'Escape') cancel()
  }}>
    <header>
      <h1>WHO YOU GOT?</h1>
      <p>Two legends. One vote.</p>
    </header>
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
            <button className="action" disabled={preview} onClick={() => setPreview(true)}>Confirm vote</button>
            <button className="back" ref={back} onClick={cancel}>Go back</button>
            {preview && <p className="notice" role="status">Preview only. No vote recorded.</p>}
          </div> : <button id={name} className="choose" disabled={!!pick} aria-label={'Vote for ' + name}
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
    <footer>{total === undefined ? 'Biggie vs Tupac' :
      total.toLocaleString('en-US') + (total === 1 ? ' vote cast' : ' votes cast')}</footer>
  </main>
}
