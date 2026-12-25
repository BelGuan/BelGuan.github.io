import { useEffect, useRef, useState } from 'react'
import { computerScreen, me, wallpaper } from './content.js'
import { drawDithered } from './dither.js'
import sceneNow from './scene.json'
import sceneLow from './scene-low.json'

const ZOOM_MS = 750

// TEMPORARY: three arrangements of the room to choose between. Once one is
// picked, keep its photos and remove the switch.
const layouts = { now: 'Now', closer: 'Closer', lower: 'Lower' }
const firstLayout = new URLSearchParams(location.search).get('room') ?? 'lower'
let scene = sceneNow
let folder = '/scene'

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

// Every photo comes in two lights, stacked. Turning the lamp on or off fades
// the evening one in or out.
const Photo = ({ name }) => (
  <>
    <img src={`${folder}/${name}-day.webp`} alt="" draggable="false" />
    <img className="night" src={`${folder}/${name}-night.webp`} alt="" draggable="false" />
  </>
)

const Backdrop = ({ light }) => (
  <picture>
    <source media="(max-aspect-ratio: 3/4)" srcSet={`${folder}/tall-${light}.webp`} />
    <img className={`backdrop ${light}`} src={`${folder}/wide-${light}.webp`} alt="" draggable="false" />
  </picture>
)

// The computer's little screen: the drawing as pixels, a few files, and an
// invitation. Zooming in blows the pixels up, and the desktop takes over.
const PIXEL = 2
function TinyScreen() {
  const ref = useRef(null)
  useEffect(() => {
    const img = new Image()
    const draw = () => {
      const canvas = ref.current
      if (!canvas || !img.naturalWidth) return
      canvas.style.width = canvas.style.height = '100%'
      drawDithered(canvas, img, PIXEL)
      // Whole pixels only, or the dots turn into stripes
      canvas.style.width = `${canvas.width * PIXEL}px`
      canvas.style.height = `${canvas.height * PIXEL}px`
    }
    img.onload = draw
    img.src = wallpaper
    addEventListener('resize', draw)
    return () => removeEventListener('resize', draw)
  }, [])
  const [left, top, width, height] = computerScreen.map((n) => `${n}%`)
  return (
    <span className="tiny-screen" style={{ left, top, width, height }}>
      <canvas ref={ref} />
      <span className="tiny-files" aria-hidden="true">
        {[0, 1, 2, 3, 4].map((n) => (
          <svg key={n} viewBox="0 0 12 10" shapeRendering="crispEdges">
            <path fill="#2a2440" d="M0 0h6v1h6v9H0z" />
            <path fill="#fffaf1" d="M1 1h4v1h6v7H1z" />
          </svg>
        ))}
      </span>
      <span className="tiny-hint" aria-hidden="true">click to open</span>
    </span>
  )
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
  const [layout, setLayout] = useState(firstLayout in layouts ? firstLayout : 'lower')
  scene = layout === 'lower' ? sceneLow : sceneNow
  folder = layout === 'lower' ? '/scene/low' : '/scene'
  const deskRef = useRef(null)
  const computerRef = useRef(null)

  function enter(name) {
    if (zoom) return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return onEnter(name)
    const s = computerRef.current.querySelector('canvas').getBoundingClientRect()
    const { clientWidth: w, clientHeight: h } = deskRef.current
    const scale = Math.max(w / s.width, h / s.height)
    const x = w / 2 - scale * (s.left + s.width / 2)
    const y = h / 2 - scale * (s.top + s.height / 2)
    setZoom({ transform: `translate(${x}px, ${y}px) scale(${scale})`, transitionDuration: `${ZOOM_MS}ms` })
    setTimeout(() => onEnter(name), ZOOM_MS)
  }

  return (
    <div className={`desk ${zoom ? 'zooming' : ''} ${lampOn ? 'evening' : ''}`} ref={deskRef} style={zoom ?? undefined}>
      <main className={`room ${layout}`} key={layout}>
        <Backdrop light="day" />
        <Backdrop light="night" />
        <button className="cameras" aria-label="Old cameras: take a photo" onClick={() => setShots(shots + 1)} />
        <Toy name="plant" label="Little plant on books" />
        <Toy name="brushes" label="Jar of brushes" />
        <button ref={computerRef} className="thing at-computer" style={place('computer')} onClick={() => enter()} aria-label="Open the computer: about me, experience, projects, sketchbook and résumé">
          <TinyScreen />
          <span className="photo">
            <Photo name="computer" />
          </span>
        </button>
        <Toy name="lamp" label={lampOn ? 'Turn the lamp off' : 'Turn the lamp on'} onClick={() => setLampOn(!lampOn)} />
      </main>
      <header>
        <h1>{me.name}</h1>
        <nav aria-label="Links">
          <a href={me.github} target="_blank" rel="noreferrer">GitHub</a>
          <a href={me.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
          <a href={`mailto:${me.email}`}>Email</a>
        </nav>
      </header>
      <div className="switch" role="group" aria-label="Compare rooms">
        {Object.entries(layouts).map(([key, label], i) => (
          <button
            key={key}
            aria-pressed={layout === key}
            onClick={() => {
              history.replaceState(null, '', `?room=${key}`)
              setLayout(key)
            }}
          >
            {i + 1} {label}
          </button>
        ))}
      </div>
      <footer>
        <button onClick={() => enter('credits')}>Photo credits</button>
      </footer>
      {shots > 0 && <div key={shots} className="flash" />}
    </div>
  )
}
