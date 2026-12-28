import { useEffect, useRef, useState } from 'react'
import { ClockHands, timeText, useNow } from './Clock.jsx'
import { computerScreen, me, wallpaper, songs } from './content.js'
import { drawDithered } from './dither.js'
import LinkBook, { BOOKS } from './LinkBook.jsx'
import { RadioDisplay } from './NowPlaying.jsx'
import { muteRadio, toggleRadio, useRadio } from './radio.js'
import photoScene from './scene.json'
import lowPolyScene from './scene-lowpoly.json'
import { isMuted, loadSounds, playLamp, scootChair, setMuted } from './sound.js'
import { useZoom } from './useZoom.js'

const ZOOM_MS = 750

// The same room twice: as vintage low poly, drawn by art-styles/ps1.js, or as
// photos (add ?style=photo to the address).
const LOW_POLY = new URLSearchParams(location.search).get('style') !== 'photo'
const PICTURES = LOW_POLY ? '/scene-lowpoly' : '/scene'
const scene = LOW_POLY ? lowPolyScene : photoScene
const percent = ([left, top, width, height]) => ({ left: `${left}%`, top: `${top}%`, width: `${width}%`, height: `${height}%` })

// scene.json says where each object sits, in % of the room photo. There is one
// arrangement for wide windows and one for tall ones; desk.css picks.
function place(name) {
  const style = {}
  for (const [size, { at }] of ['wide', 'tall'].map((size) => [size, scene[size]])) {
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
    <img src={`${PICTURES}/${name}-day.webp`} alt="" draggable="false" />
    <img className="night" src={`${PICTURES}/${name}-night.webp`} alt="" draggable="false" />
  </>
)

const Backdrop = ({ light }) => (
  <picture>
    <source media="(max-aspect-ratio: 3/4)" srcSet={`${PICTURES}/tall-${light}.webp`} />
    <img className={`backdrop ${light}`} src={`${PICTURES}/wide-${light}.webp`} alt="" draggable="false" />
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
      if (!canvas?.parentElement.clientHeight || !img.naturalWidth) return
      canvas.style.width = canvas.style.height = '100%'
      drawDithered(canvas, img, PIXEL)
      // Whole pixels only, or the dots turn into stripes
      canvas.style.width = `${canvas.width * PIXEL}px`
      canvas.style.height = `${canvas.height * PIXEL}px`
    }
    img.onload = draw
    img.src = wallpaper
    // Also fires once the computer's photo has loaded and given the screen a size
    const watch = new ResizeObserver(draw)
    watch.observe(ref.current.parentElement)
    return () => watch.disconnect()
  }, [])
  return (
    <span className="tiny-screen" style={percent(scene.parts?.glass ?? computerScreen)}>
      <canvas ref={ref} />
      <span className="tiny-files" aria-hidden="true">
        {[0, 1, 2, 3, 4].map((n) => (
          <svg key={n} viewBox="0 0 12 10" shapeRendering="crispEdges">
            <path fill="#2a2440" d="M0 0h6v1h6v9H0z" />
            <path fill="#fffaf1" d="M1 1h4v1h6v7H1z" />
          </svg>
        ))}
      </span>
      <span className="tiny-hint" aria-hidden="true">click to start</span>
    </span>
  )
}

// Part of the room, but it does nothing, so it stays still.
const Still = ({ name }) => (
  <span className={`thing still at-${name}`} style={place(name)}>
    <span className="photo">
      <Photo name={name} />
    </span>
  </span>
)

// Twinkles now and then on anything you can click, until you have clicked it.
// The things take turns, so the room never flickers all at once.
const TURNS = ['radio', 'lamp', 'cat', 'frog', 'computer', 'bunny', 'book-linkedin', 'book-github', 'book-email']
const Twinkle = ({ name }) => (
  <svg className="twinkle" viewBox="0 0 9 9" shapeRendering="crispEdges" aria-hidden="true" style={{ animationDelay: `${1 + TURNS.indexOf(name) * 0.9}s` }}>
    <path fill="#ffd36b" d="M4 0h1v3h1v1h3v1H6v1H5v3H4V6H3V5H0V4h3V3h1z" />
    <path fill="#fffaf1" d="M4 2h1v2h2v1H5v2H4V5H2V4h2z" />
  </svg>
)

// Post-its for the photo room. In low poly they are part of the picture.
const NOTES = { radio: ['click', 'to', 'play'], lamp: ['click', 'me'] }

// Things you can click. They move when pointed at and hop when clicked.
function Toy({ name, label, onClick, children }) {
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
        {children}
        {!hops && <Twinkle name={name} />}
      </span>
      {!LOW_POLY && NOTES[name] && <span className="postit" aria-hidden="true">{NOTES[name].map((line) => <span key={line}>{line}</span>)}</span>}
    </button>
  )
}

// On its own, so only the clock is redrawn every second
function AlarmClock() {
  const now = useNow()
  return (
    <span className="thing toy at-clock" style={place('clock')} role="img" aria-label={`Alarm clock: ${timeText(now)}`}>
      <span className="photo">
        <Photo name="clock" />
        <ClockHands now={now} dial={scene.parts?.dial} />
      </span>
    </span>
  )
}

// Little characters who only live in the low poly room
const FRIENDS = { bunny: 'Bunny in a scarf', frog: 'Frog in a mushroom hat', cat: 'Cat listening to headphones' }

export default function Desk({ onEnter }) {
  const [zoom, setZoom] = useState(null)
  const [lampOn, setLampOn] = useState(true)
  const [quiet, setQuiet] = useState(isMuted)
  const [touched, setTouched] = useState(false) // has clicked something in the room
  const [book, setBook] = useState(null) // the one taken off the shelf
  const [read, setRead] = useState([])
  const radio = useRadio()
  const viewRef = useRef(null)
  const deskRef = useRef(null)
  const computerRef = useRef(null)

  useEffect(loadSounds, [])
  useZoom(viewRef)

  function changeSound(off) {
    setMuted(off)
    muteRadio(off)
    setQuiet(off)
  }

  function openBook(e, name) {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return
    setRead([...read, name])
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return // just a link
    e.preventDefault()
    const r = e.currentTarget.getBoundingClientRect()
    setBook({ name, x: r.left + r.width / 2, y: r.top + r.height / 2 })
  }

  function enter(name) {
    if (zoom) return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return onEnter(name)
    const s = computerRef.current.querySelector('canvas').getBoundingClientRect()
    const { clientWidth: w, clientHeight: h } = deskRef.current
    const scale = Math.max(w / s.width, h / s.height)
    const x = w / 2 - scale * (s.left + s.width / 2)
    const y = h / 2 - scale * (s.top + s.height / 2)
    setZoom({ transform: `translate(${x}px, ${y}px) scale(${scale})`, transitionDuration: `${ZOOM_MS}ms` })
    scootChair()
    setTimeout(() => onEnter(name), ZOOM_MS)
  }

  return (
    <div className={`desk ${LOW_POLY ? 'low-poly' : ''} ${radio.on ? 'music' : ''} ${zoom ? 'zooming' : ''} ${lampOn ? 'evening' : ''}`} ref={deskRef} style={{ ...zoom, '--nod': `${120 / songs[radio.song].bpm}s` }}>
      <div className="view" ref={viewRef}>
      <main className="room" onClick={(e) => e.target.closest('button, a') && setTouched(true)}>
        <Backdrop light="day" />
        <Backdrop light="night" />
        {LOW_POLY && <div className="glow" />}
        {LOW_POLY && <Still name="camera-folding" />}
        {LOW_POLY && <Still name="camera-polaroid" />}
        {LOW_POLY && <Still name="camera-box" />}
        {LOW_POLY && <h1 className="unseen">{me.name}</h1>}
        {LOW_POLY && Object.entries(BOOKS).map(([name, { title, href }]) => (
          <a key={name} className={`thing link-book at-book-${name} ${book?.name === name ? 'taken' : ''}`} style={place(`book-${name}`)} href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noreferrer" aria-label={title} draggable="false" onClick={(e) => openBook(e, name)}>
            <span className="photo">
              <Photo name={`book-${name}`} />
              {!read.includes(name) && <Twinkle name={`book-${name}`} />}
            </span>
          </a>
        ))}
        <AlarmClock />
        <Still name="plant" />
        <Still name="brushes" />
        {LOW_POLY && Object.entries(FRIENDS).map(([name, label]) => <Toy key={name} name={name} label={label} />)}
        <button ref={computerRef} className="thing at-computer" style={place('computer')} onClick={() => enter()} aria-label="Open the computer: about me, experience, projects, sketchbook and résumé">
          <TinyScreen />
          <span className="photo">
            <Photo name="computer" />
            {!touched && <Twinkle name="computer" />}
          </span>
        </button>
        <Toy
          name="radio"
          label={radio.on ? 'Turn the radio off' : 'Turn the radio on: cosy game music'}
          onClick={() => {
            if (!radio.on) changeSound(false) // asking for music means wanting sound
            toggleRadio()
          }}
        >
          <span className={radio.on ? 'dial on' : 'dial'} style={scene.parts && percent(scene.parts.lit)} />
        </Toy>
        <Toy name="lamp" label={lampOn ? 'Turn the lamp off' : 'Turn the lamp on'} onClick={() => {
            playLamp(!lampOn)
            setLampOn(!lampOn)
          }} />
      </main>
      </div>
      {LOW_POLY && <div className="dusk" />}
      {!LOW_POLY && <header>
        <h1>{me.name}</h1>
        <nav aria-label="Links">
          <a href={me.github} target="_blank" rel="noreferrer">GitHub</a>
          <a href={me.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
          <a href={`mailto:${me.email}`}>Email</a>
        </nav>
      </header>}
      <RadioDisplay />
      <footer>
        <button
          aria-pressed={!quiet}
          aria-label={`sound ${quiet ? 'off' : 'on'}`}
          onClick={() => changeSound(!quiet)}
        >
          <svg viewBox="0 0 11 9" shapeRendering="crispEdges" aria-hidden="true">
            <path d="M0 3h2V2h1V1h1V0h1v9H4V8H3V7H2V6H0z" />
            <path d={quiet ? 'M7 3h1v1h1v1h1v1h1v1h-1V6H9V5H8V4H7zM10 3h1v1h-1zM9 4h1v1H9zM8 5h1v1H8zM7 6h1v1H7z' : 'M7 3h1v3H7zM8 1h1v1h1v5H9v1H8V7h1V2H8z'} />
          </svg>
          <span className="wordy">sound {quiet ? 'off' : 'on'}</span>
        </button>
        <button aria-label="photo credits" onClick={() => enter('credits')}><span><span className="wordy">photo </span>credits</span></button>
      </footer>
      {book && <LinkBook key={book.name} {...book} onClose={() => setBook(null)} />}
    </div>
  )
}
