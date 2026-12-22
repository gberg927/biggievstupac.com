import { measure } from './events'
import { useState } from 'react'
import { cards } from './share'

export function Share({ vote }: { vote: string }) {
  const [open, setOpen] = useState(false)
  const [message, setMessage] = useState('')
  const card = vote === 'tupac' ? cards.tupac : cards.biggie
  const url = new URL(card.path, window.location.origin).href
  const encoded = encodeURIComponent(url)

  async function share() {
    setMessage('')
    if (open) return setOpen(false)
    measure('share')
    if (navigator.share) {
      try {
        await navigator.share({ text: card.text, url })
        return
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') return
      }
    }
    setOpen(true)
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      setMessage('Link copied.')
    } catch {
      setMessage('Select and copy the link below.')
    }
  }

  return <div className="share">
    <button className="share-trigger" aria-expanded={open} onClick={share}>{open ? 'Close sharing' : 'Share my pick ↗'}</button>
    {open && <div className="share-options">
      <p>{card.text}</p>
      <button onClick={copy}>Copy link</button>
      <a href={'https://twitter.com/intent/tweet?text=' + encodeURIComponent(card.text) + '&url=' + encoded} target="_blank" rel="noreferrer">X</a>
      <a href={'https://www.facebook.com/sharer/sharer.php?u=' + encoded} target="_blank" rel="noreferrer">Facebook</a>
      <a href={'https://wa.me/?text=' + encodeURIComponent(card.text + ' ' + url)} target="_blank" rel="noreferrer">WhatsApp</a>
      <p aria-live="polite">{message}</p>
      <input aria-label="Share link" readOnly value={url} onFocus={event => event.currentTarget.select()} />
    </div>}
  </div>
}
