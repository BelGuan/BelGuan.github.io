import { useEffect, useRef } from 'react'
import { me } from './content.js'

// The three books on the shelf are the links. art-styles/ps1.js draws them.
export const BOOKS = {
  github: { title: 'GitHub', href: me.github, line: 'my code lives here', cover: '#4c6140' },
  linkedin: { title: 'LinkedIn', href: me.linkedin, line: 'the grown-up version', cover: '#a03c33' },
  email: { title: 'Email', href: `mailto:${me.email}`, line: 'write me a letter', cover: '#b98436' },
}
const FLIP_MS = 900 // Safari only allows a new tab within a second of the click

// Taken off the shelf: it grows, flips open, then takes you there.
export default function LinkBook({ name, x, y, onClose }) {
  const { title, href, line, cover } = BOOKS[name]
  const link = useRef(null)
  const web = href.startsWith('http')

  useEffect(() => {
    const before = document.activeElement
    link.current.focus({ preventScroll: true })
    let shut
    const go = setTimeout(() => {
      if (!web) return void (location.href = href) // stays open, so the address can be read
      const tab = window.open(href, '_blank')
      if (!tab) return // blocked: the link on the page still works
      tab.opener = null
      shut = setTimeout(onClose, 700)
    }, FLIP_MS)
    const onKey = (e) => e.key === 'Escape' && onClose()
    addEventListener('keydown', onKey)
    return () => {
      clearTimeout(go)
      clearTimeout(shut)
      removeEventListener('keydown', onKey)
      before?.focus?.({ preventScroll: true })
    }
  }, [])

  return (
    <div className="reading" onClick={onClose}>
      <div className="open-book" role="dialog" aria-label={title} style={{ '--x': `${x}px`, '--y': `${y}px`, '--cover': cover }} onClick={(e) => e.stopPropagation()}>
        <div className="leaf right">
          <p>{line}</p>
          <a ref={link} href={href} target={web ? '_blank' : undefined} rel="noreferrer">{href.replace(/^(https:\/\/|mailto:)/, '').replace(/([/@])/, '$1\u200b')}</a>
        </div>
        <div className="flap" aria-hidden="true">
          <div className="front">{title}</div>
          <div className="leaf left">{title}</div>
        </div>
      </div>
    </div>
  )
}
