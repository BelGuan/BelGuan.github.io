import { useEffect, useRef, useState } from 'react'
import Cutout from './Cutout.jsx'
import { computerScreen, credits, me, wallpaper } from './content.js'
import { drawDithered } from './dither.js'
import { folders } from './folders.jsx'

const ZOOM_MS = 750

// The computer's little screen shows the drawing as pixels. Zooming in blows
// those pixels up, and the desktop picks up from there and sharpens them.
function TinyScreen() {
  const ref = useRef(null)
  useEffect(() => {
    const img = new Image()
    const draw = () => ref.current && img.naturalWidth && drawDithered(ref.current, img, ref.current.clientWidth / 100)
    img.onload = draw
    img.src = wallpaper
    addEventListener('resize', draw)
    return () => removeEventListener('resize', draw)
  }, [])
  const [left, top, width, height] = computerScreen.map((n) => `${n}%`)
  return <canvas ref={ref} className="tiny-screen" style={{ left, top, width, height }} />
}

export default function Desk({ onEnter }) {
  const [zoom, setZoom] = useState(null)
  const deskRef = useRef(null)
  const computerRef = useRef(null)

  function enter(folder) {
    if (zoom) return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return onEnter(folder)
    const s = computerRef.current.querySelector('canvas').getBoundingClientRect()
    const { clientWidth: w, clientHeight: h } = deskRef.current
    const scale = Math.max(w / s.width, h / s.height)
    const x = w / 2 - scale * (s.left + s.width / 2)
    const y = h / 2 - scale * (s.top + s.height / 2)
    setZoom({ transform: `translate(${x}px, ${y}px) scale(${scale})`, transitionDuration: `${ZOOM_MS}ms` })
    setTimeout(() => onEnter(folder), ZOOM_MS)
  }

  return (
    <div className={`desk ${zoom ? 'zooming' : ''}`} ref={deskRef} style={zoom ?? undefined}>
      <header>
        <h1>{me.name}</h1>
        <nav aria-label="Links">
          <a href={me.github} target="_blank" rel="noreferrer">GitHub</a>
          <a href={me.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
          <a href={`mailto:${me.email}`}>Email</a>
        </nav>
      </header>
      <main className="stage">
        <button ref={computerRef} className="thing at-computer" onClick={() => enter()} aria-label="Computer: look around">
          <TinyScreen />
          <Cutout name="computer" />
        </button>
        {Object.entries(folders).map(([name, { label }]) => (
          <button key={name} className={`thing at-${name}`} onClick={() => enter(name)}>
            <Cutout name={name} />
            <span className="tag">{label}</span>
          </button>
        ))}
        <a className="thing at-resume" href={me.resume} target="_blank" rel="noreferrer">
          <Cutout name="resume" />
          <span className="tag">Résumé</span>
        </a>
      </main>
      <footer>
        {credits.map((c) => (
          <p key={c.source}>
            <a href={c.source} target="_blank" rel="noreferrer">{c.what}</a> by {c.by},{' '}
            <a href={c.licenceUrl} target="_blank" rel="noreferrer">{c.licence}</a>, {c.changes}
          </p>
        ))}
      </footer>
    </div>
  )
}
