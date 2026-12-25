import { useEffect, useRef, useState } from 'react'
import { me } from './content.js'
import Cutout from './Cutout.jsx'
import Desk from './Desk.jsx'
import { folders, hidden } from './folders.jsx'
import NowPlaying from './NowPlaying.jsx'
import Prompt from './Prompt.jsx'
import { scootChair } from './sound.js'
import Wallpaper from './Wallpaper.jsx'
import Window from './Window.jsx'

function Clock() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 10_000)
    return () => clearInterval(t)
  }, [])
  return <time>{now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</time>
}

function Computer({ start, onLeave }) {
  const [open, setOpen] = useState(start ? [start] : []) // folder names, back to front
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
    const onKey = (e) => {
      if (e.key !== 'Escape') return
      if (open.length) close(open.at(-1))
      else onLeave()
    }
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
                  <Cutout name={name} />
                  <span>{name}</span>
                </button>
              </li>
            ))}
            <li>
              <a href={me.resume} target="_blank" rel="noreferrer">
                <Cutout name="resume" />
                <span>resume.pdf</span>
              </a>
            </li>
          </ul>

          {Object.entries({ ...folders, ...hidden }).map(([name, { title, View }], slot) =>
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
      <div className="chin">
        <button onClick={onLeave}>Back to the desk</button>
        <NowPlaying />
        <i aria-hidden="true" />
      </div>
    </div>
  )
}

export default function App() {
  const [view, setView] = useState({ at: 'desk' })
  const leave = () => {
    scootChair()
    setView({ at: 'desk' })
  }
  return view.at === 'desk' ? (
    <Desk onEnter={(start) => setView({ at: 'computer', start })} />
  ) : (
    <Computer start={view.start} onLeave={leave} />
  )
}
