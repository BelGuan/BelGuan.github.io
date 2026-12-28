import { useEffect, useRef, useState } from 'react'
import { me } from './content.js'
import { folders, label } from './folders.jsx'
import Icon from './Icon.jsx'

function Clock() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 10_000)
    return () => clearInterval(t)
  }, [])
  return (
    <time title={now.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}>
      {now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
    </time>
  )
}

export const LINKS = [
  { icon: 'github', label: 'GitHub', href: me.github },
  { icon: 'linkedin', label: 'LinkedIn', href: me.linkedin },
  { icon: 'email', label: 'Email', href: `mailto:${me.email}` },
]
export const away = (href) => (href.startsWith('mailto:') ? { href } : { href, target: '_blank', rel: 'noreferrer' })

export default function Taskbar({ tasks, active, onOpen, onTask, onLeave }) {
  const [menu, setMenu] = useState(false)
  const start = useRef(null)
  const box = useRef(null)

  useEffect(() => {
    if (!menu) return
    const outside = (e) => box.current.contains(e.target) || setMenu(false)
    // Runs before the desktop hears Escape, so only the menu closes
    const onKey = (e) => {
      if (e.key !== 'Escape') return
      e.stopPropagation()
      setMenu(false)
      start.current.focus()
    }
    addEventListener('pointerdown', outside)
    addEventListener('keydown', onKey, true)
    return () => {
      removeEventListener('pointerdown', outside)
      removeEventListener('keydown', onKey, true)
    }
  }, [menu])

  const open = (name) => {
    setMenu(false)
    onOpen(name)
  }

  return (
    <footer className="taskbar">
      <div className="start" ref={box}>
        <button ref={start} className="start-button" aria-expanded={menu} onClick={() => setMenu(!menu)}>
          <Icon name="start" size={24} /> Start
        </button>
        {menu && (
          <nav className="start-menu" aria-label="Start menu">
            <p aria-hidden="true">belinda guan</p>
            <ul>
              {Object.keys(folders).map((name) => (
                <li key={name}><button onClick={() => open(name)}><Icon name={name} />{label(name)}</button></li>
              ))}
              {LINKS.map((l) => (
                <li key={l.icon}><a {...away(l.href)} onClick={() => setMenu(false)}><Icon name={l.icon} />{l.label}</a></li>
              ))}
              <li><button onClick={() => open('credits')}><Icon name="credits" />Photo credits</button></li>
              <li><button onClick={onLeave}><Icon name="leave" />Shut down</button></li>
            </ul>
          </nav>
        )}
      </div>
      <ul className="tasks" aria-label="Open windows">
        {tasks.map((name) => (
          <li key={name}>
            <button aria-pressed={name === active} onClick={() => onTask(name)}>
              <Icon name={name} size={16} /> <span>{label(name)}</span>
            </button>
          </li>
        ))}
      </ul>
      <Clock />
    </footer>
  )
}
