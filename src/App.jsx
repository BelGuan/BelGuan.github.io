import { useEffect, useState } from 'react'
import { me } from './content.js'
import Desk from './Desk.jsx'
import { folders, hidden, label } from './folders.jsx'
import Icon from './Icon.jsx'
import NowPlaying from './NowPlaying.jsx'
import { scootChair } from './sound.js'
import Taskbar, { away, LINKS } from './Taskbar.jsx'
import Wallpaper from './Wallpaper.jsx'
import Window from './Window.jsx'

function Computer({ start, onLeave }) {
  const [tasks, setTasks] = useState(start ? [start] : []) // open windows, in the order they were opened
  const [stack, setStack] = useState(tasks) // the ones on show, back to front
  const [project, setProject] = useState(null)
  const [replay, setReplay] = useState(0)
  const active = stack.at(-1)

  const show = (name) => {
    setTasks((t) => (t.includes(name) ? t : [...t, name]))
    setStack((s) => (s.at(-1) === name ? s : [...s.filter((n) => n !== name), name]))
  }
  const minimise = (name) => setStack((s) => s.filter((n) => n !== name))
  const close = (name) => {
    minimise(name)
    setTasks((t) => t.filter((n) => n !== name))
  }

  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape') return
      if (active) close(active)
      else onLeave()
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [active])

  const tools = {
    selected: project,
    onSelect: setProject,
    onOpen: show,
    onProject: (file) => {
      setProject(file)
      show('projects')
    },
    onRedraw: () => {
      setStack([])
      setReplay((n) => n + 1)
    },
  }

  return (
    <div className="monitor">
      <div className="screen">
        <Wallpaper replay={replay} />
        <h1 className="unseen">{me.name}</h1>

        <main className="desktop">
          <div className="icons">
            <ul>
              {Object.keys(folders).map((name) => (
                <li key={name}>
                  <button onClick={() => show(name)}>
                    <Icon name={name} size={64} />
                    <span>{label(name)}</span>
                  </button>
                </li>
              ))}
            </ul>
            <ul>
              {LINKS.map((l) => (
                <li key={l.icon}>
                  <a {...away(l.href)}>
                    <Icon name={l.icon} size={64} />
                    <span>{l.label}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {Object.entries({ ...folders, ...hidden }).map(([name, { title, View }], slot) =>
            tasks.includes(name) ? (
              <Window
                key={name}
                name={name}
                title={title}
                slot={slot}
                z={stack.indexOf(name) + 1}
                active={name === active}
                small={!stack.includes(name)}
                onFocus={() => show(name)}
                onMinimise={() => minimise(name)}
                onClose={() => close(name)}
              >
                <View {...tools} />
              </Window>
            ) : null,
          )}
        </main>

        <Taskbar
          tasks={tasks}
          active={active}
          onOpen={show}
          onTask={(name) => (name === active ? minimise(name) : show(name))}
          onLeave={onLeave}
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
