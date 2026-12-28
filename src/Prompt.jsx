import { useEffect, useRef, useState } from 'react'
import { projects } from './content.js'

const FILES = ['about_me', 'experience', 'projects', 'sketchbook', 'resume']

const HELP = [
  'ls            list everything here',
  'open <name>   open a folder or project',
  'resume        open my résumé',
  'credits       who took the photos',
  'clear         wipe this window',
  'There is one more command. Think like a painter: "re____"',
]

export default function Prompt({ onOpen, onProject, onRedraw }) {
  const [text, setText] = useState('')
  const [log, setLog] = useState([])
  const past = useRef([])
  const at = useRef(0)
  const endRef = useRef(null)

  useEffect(() => {
    if (log.length) endRef.current.scrollIntoView({ block: 'nearest' })
  }, [log])

  function run(line) {
    const [cmd, ...rest] = line.toLowerCase().split(/\s+/)
    const name = rest.join('_').replace(/[-\s]/g, '_').replace(/\/$|\.(txt|py|pdf)$/, '')

    if (cmd === 'help') return HELP
    if (cmd === 'ls') return [FILES.join('   ').replace('resume', 'resume.pdf')]
    if (cmd === 'resume') return onOpen('resume'), ['Opened resume.pdf.']
    if (cmd === 'open' || cmd === 'cd' || cmd === 'cat') {
      if (!name) return ['Open what? Try: open projects']
      const folder = FILES.find((f) => f === name || f.split('_')[0] === name)
      if (folder) return onOpen(folder), [`Opened ${folder}.`]
      const project = projects.find((p) => p.file === name)
      if (project) return onProject(project.file), [`Opened ${project.title}.`]
      return [`No "${name}" here. Type ls to see what there is.`]
    }
    if (cmd === 'credits' || (cmd === 'open' && name === 'credits')) return onOpen('credits'), ['Opened credits.']
    if (cmd === 'redraw') return onRedraw(), ['Starting from the first pixels...']
    return [`I don't know "${cmd}". Type help for the list.`]
  }

  function submit(e) {
    e.preventDefault()
    const line = text.trim()
    setText('')
    if (!line) return
    past.current.push(line)
    at.current = past.current.length
    if (line.toLowerCase() === 'clear') {
      setLog([])
      return
    }
    const out = run(line)
    setLog((l) => [...l, `> ${line}`, ...out].slice(-40))
  }

  function recall(e) {
    const step = { ArrowUp: -1, ArrowDown: 1 }[e.key]
    if (!step) return
    e.preventDefault()
    at.current = Math.min(Math.max(at.current + step, 0), past.current.length)
    setText(past.current[at.current] ?? '')
  }

  return (
    <form className="prompt" onSubmit={submit}>
      <p>belinda's computer. Type help for a list of commands.</p>
      <div className="log" role="log">
        {log.map((l, i) => (
          <div key={i}>{l}</div>
        ))}
      </div>
      <label ref={endRef}>
        <span aria-hidden="true">&gt;</span>
        <input
          id="command"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={recall}
          aria-label="Command line. Type help for commands."
          autoComplete="off"
          autoCapitalize="off"
          spellCheck="false"
        />
      </label>
    </form>
  )
}
