import { useEffect, useRef } from 'react'
import { me } from './content.js'

// The three books on the shelf are the links. art-styles/ps1.js draws them
// closed, and art-styles/book.js draws them opening. The words on the pages are
// part of the drawing: after changing a link, change it there too and redraw.
export const BOOKS = {
  github: { title: 'GitHub', href: me.github },
  linkedin: { title: 'LinkedIn', href: me.linkedin },
  email: { title: 'Email', href: `mailto:${me.email}` },
}
const picture = (name) => `/scene-lowpoly/open-${name}.webp`
const DOUBLE_CLICK_MS = 450

// So the first book opens without a wait
export const loadBooks = () => Object.keys(BOOKS).forEach((name) => (new Image().src = picture(name)))

// Taken off the shelf: it grows, flips open and waits. Only the address goes
// anywhere; a click on anything else puts the book back.
export default function LinkBook({ name, x, y, onClose }) {
  const { title, href } = BOOKS[name]
  const book = useRef(null)
  const web = href.startsWith('http')

  useEffect(() => {
    const before = document.activeElement
    book.current.focus({ preventScroll: true })
    const onKey = (e) => e.key === 'Escape' && onClose()
    // The second half of a double click on the shelf shouldn't close it again
    const opened = performance.now()
    const onClick = () => performance.now() - opened > DOUBLE_CLICK_MS && onClose()
    addEventListener('keydown', onKey)
    addEventListener('click', onClick)
    return () => {
      removeEventListener('keydown', onKey)
      removeEventListener('click', onClick)
      before?.focus?.({ preventScroll: true })
    }
  }, [])

  return (
    <div className="reading">
      <div ref={book} className="open-book" role="dialog" aria-label={title} tabIndex={-1} style={{ '--x': `${x}px`, '--y': `${y}px`, backgroundImage: `url(${picture(name)})` }}>
        {/* The email book stays open, in case no mail app does */}
        <a href={href} target={web ? '_blank' : undefined} rel="noreferrer" aria-label={href.replace(/^(https:\/\/|mailto:)/, '')} onClick={(e) => web || e.nativeEvent.stopImmediatePropagation()} />
        <button aria-label="Close the book" onClick={onClose} />
      </div>
    </div>
  )
}
