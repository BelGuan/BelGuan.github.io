import { useEffect, useRef, useState } from 'react'
import { computerScreen, me, wallpaper } from './content.js'
import { drawDithered } from './dither.js'
import { folders } from './folders.jsx'
import scene from './scene.json'

const ZOOM_MS = 750

// scene.json says where each object sits, in % of the room photo. There is one
// arrangement for wide windows and one for tall ones; desk.css picks.
function place(name) {
  const style = {}
  for (const [size, { at }] of Object.entries(scene)) {
    if (!at[name]) continue
    const [x, y, w] = at[name]
    Object.assign(style, { [`--${size}-x`]: `${x}%`, [`--${size}-y`]: `${y}%`, [`--${size}-w`]: `${w}%` })
  }
  return style
}

const Photo = ({ name }) => <img src={`/scene/${name}.webp`} alt="" draggable="false" />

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

// Things that are only there to be played with: they hop when clicked.
function Toy({ name, label, onClick }) {
  const [hops, setHops] = useState(0)
  return (
    <button
      className={`thing toy at-${name}`}
      style={place(name)}
      aria-label={label}
      onClick={() => {
        setHops(hops + 1)
        onClick?.()
      }}
    >
      <span key={hops} className={hops ? 'photo hop' : 'photo'}>
        <Photo name={name} />
      </span>
    </button>
  )
}

export default function Desk({ onEnter }) {
  const [zoom, setZoom] = useState(null)
  const [lampOn, setLampOn] = useState(true)
  const [shots, setShots] = useState(0)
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
    <div className={`desk ${zoom ? 'zooming' : ''} ${lampOn ? 'evening' : ''}`} ref={deskRef} style={zoom ?? undefined}>
      <main className="room">
        <picture>
          <source media="(max-aspect-ratio: 3/4)" srcSet="/scene/tall.webp" />
          <img className="backdrop" src="/scene/wide.webp" alt="" draggable="false" />
        </picture>
        <div className="wall-glow" />
        <button className="cameras" aria-label="Old cameras: take a photo" onClick={() => setShots(shots + 1)} />
        <Toy name="bushy" label="Plant" />
        <Toy name="brushes" label="Jar of brushes" />
        <button ref={computerRef} className="thing at-computer" style={place('computer')} onClick={() => enter()} aria-label="Computer: look around">
          <TinyScreen />
          <span className="photo">
            <Photo name="computer" />
          </span>
        </button>
        {['projects', 'about_me', 'experience', 'sketchbook'].map((name) => (
          <button key={name} className={`thing at-${name}`} style={place(name)} onClick={() => enter(name)}>
            <span className="photo">
              <Photo name={name} />
            </span>
            <span className="tag">{folders[name].label}</span>
          </button>
        ))}
        <a className="thing at-resume" style={place('resume')} href={me.resume} target="_blank" rel="noreferrer">
          <span className="photo">
            <Photo name="resume" />
          </span>
          <span className="tag">Résumé</span>
        </a>
        <div className="light" />
        <Toy name="lamp" label={lampOn ? 'Turn the lamp off' : 'Turn the lamp on'} onClick={() => setLampOn(!lampOn)} />
        <div className="glow" />
      </main>
      <header>
        <h1>{me.name}</h1>
        <nav aria-label="Links">
          <a href={me.github} target="_blank" rel="noreferrer">GitHub</a>
          <a href={me.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
          <a href={`mailto:${me.email}`}>Email</a>
        </nav>
      </header>
      <footer>
        <button onClick={() => enter('credits')}>Photo credits</button>
      </footer>
      {shots > 0 && <div key={shots} className="flash" />}
    </div>
  )
}
