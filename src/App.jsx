import { useEffect, useRef, useState } from 'react'
import { me } from './content.js'
import { folders } from './folders.jsx'
import Prompt from './Prompt.jsx'
import Wallpaper from './Wallpaper.jsx'
import Window from './Window.jsx'

// 16x16 pixel icons: [colour, path]
const FOLDER = [
  ['var(--ink)', 'M1 2h6v1h1v1h7v10H1z'],
  ['var(--butter)', 'M2 3h4v1h1v1h7v8H2z'],
  ['var(--paper)', 'M2 6h12v1H2z'],
]
const page = (...marks) => [
  ['var(--ink)', 'M2 1h9v1h1v1h1v1h1v11H2z'],
  ['var(--paper)', 'M3 2h7v3h3v9H3z'],
  ...marks,
]
const ICONS = {
  about_me: page(['var(--ink)', 'M5 7h6v1H5zM5 9h6v1H5zM5 11h4v1H5z']),
  experience: page(
    ['var(--dusk)', 'M5 7h2v1H5zM8 7h3v1H8zM6 9h5v1H6z'],
    ['var(--coral)', 'M6 11h3v1H6z'],
  ),
  projects: FOLDER,
  sketchbook: [
    ['var(--ink)', 'M1 2h14v12H1z'],
    ['var(--butter)', 'M2 3h12v10H2z'],
    ['var(--coral)', 'M9 4h3v3H9z'],
    ['var(--dusk)', 'M2 11h1v-1h1V9h1V8h2v1h1v1h1v1h2v-1h2v1h1v2H2z'],
  ],
  resume: page(['var(--coral)', 'M5 6h3v3H5z'], ['var(--ink)', 'M9 7h2v1H9zM5 10h6v1H5zM5 12h5v1H5z']),
}

const Icon = ({ name }) => (
  <svg viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
    {ICONS[name].map(([fill, d]) => (
      <path key={d} fill={fill} d={d} />
    ))}
  </svg>
)

function Clock() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 10_000)
    return () => clearInterval(t)
  }, [])
  return <time>{now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</time>
}

export default function App() {
  const [open, setOpen] = useState([]) // folder names, back to front
  const [project, setProject] = useState(null)
  const [replay, setReplay] = useState(0)
  const icons = useRef({})

  const show = (name) =>
    setOpen((o) => (o.at(-1) === name ? o : [...o.filter((n) => n !== name), name]))

  const close = (name) => {
    setOpen((o) => o.filter((n) => n !== name))
    icons.current[name]?.focus()
  }

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && open.length && close(open.at(-1))
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [open])

  return (
    <div className="monitor">
      <div className="screen">
        <Wallpaper replay={replay} />

        <header className="topbar">
          <h1>{me.name}</h1>
          <nav aria-label="Links">
            <a href={me.github} target="_blank" rel="noreferrer">GitHub</a>
            <a href={me.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
            <a href={`mailto:${me.email}`}>Email</a>
          </nav>
          <Clock />
        </header>

        <main className="desktop">
          <ul className="icons">
            {Object.keys(folders).map((name) => (
              <li key={name}>
                <button ref={(el) => (icons.current[name] = el)} onClick={() => show(name)}>
                  <Icon name={name} />
                  <span>{name}</span>
                </button>
              </li>
            ))}
            <li>
              <a href={me.resume} target="_blank" rel="noreferrer">
                <Icon name="resume" />
                <span>resume.pdf</span>
              </a>
            </li>
          </ul>

          {Object.entries(folders).map(([name, { title, View }], slot) =>
            open.includes(name) ? (
              <Window
                key={name}
                title={title}
                slot={slot}
                z={open.indexOf(name) + 1}
                onFocus={() => show(name)}
                onClose={() => close(name)}
              >
                <View selected={project} onSelect={setProject} />
              </Window>
            ) : null,
          )}
        </main>

        <Prompt
          onOpen={show}
          onProject={(file) => {
            setProject(file)
            show('projects')
          }}
          onClear={() => setOpen([])}
          onRedraw={() => {
            setOpen([])
            setReplay((n) => n + 1)
          }}
        />
        <div className="scanlines" aria-hidden="true" />
      </div>
      <div className="chin" aria-hidden="true">
        <span>belinda</span>
        <i />
      </div>
    </div>
  )
}
