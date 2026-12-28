import { useEffect, useRef, useState } from 'react'
import Icon from './Icon.jsx'

const SIGNS = {
  minimise: 'M1 7h6v2H1z',
  maximise: 'M0 0h9v9H0zM1 2v6h7V2z',
  restore: 'M2 0h7v6H7v3H0V3h2zM3 1v2h4v2h1V1zM1 4v4h5V4z',
  close: 'M0 1h2v1h1v1h2V2h1V1h2v1H7v1H6v1H5v1h1v1h1v1h1v1H6V7H5V6H3v1H2v1H0V7h1V6h1V5h1V4H2V3H1V2H0z',
}
const Sign = ({ name }) => (
  <svg viewBox="0 0 9 9" width="13" height="13" shapeRendering="crispEdges" aria-hidden="true">
    <path fill="currentColor" fillRule="evenodd" d={SIGNS[name]} />
  </svg>
)

export default function Window({ name, title, slot, z, active, small, onClose, onMinimise, onFocus, children }) {
  const ref = useRef(null)
  const grab = useRef(null)
  const [pos, setPos] = useState(null) // null until dragged, so CSS places it
  const [full, setFull] = useState(false)

  // Keyboard and screen reader users land in the window that comes to the front.
  useEffect(() => {
    const box = ref.current
    if (active && !box.contains(document.activeElement)) (box.querySelector('input') ?? box).focus({ preventScroll: true })
  }, [active])

  function startDrag(e) {
    if (full || e.button !== 0 || e.target.closest('button')) return
    const box = ref.current
    grab.current = { dx: e.clientX - box.offsetLeft, dy: e.clientY - box.offsetTop }
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  function drag(e) {
    if (!grab.current) return
    const box = ref.current
    const room = box.offsetParent
    const clamp = (n, max) => Math.min(Math.max(n, 0), Math.max(max, 0))
    setPos({
      left: clamp(e.clientX - grab.current.dx, room.clientWidth - box.offsetWidth),
      top: clamp(e.clientY - grab.current.dy, room.clientHeight - box.offsetHeight),
    })
  }

  const stopDrag = () => (grab.current = null)

  return (
    <section
      ref={ref}
      className={`window slot-${slot} window-${name}${active ? ' active' : ''}${full ? ' full' : ''}`}
      style={{ ...(full ? null : pos), zIndex: z }}
      hidden={small}
      role="dialog"
      aria-label={title}
      tabIndex={-1}
      onPointerDown={onFocus}
      onFocus={onFocus}
    >
      <header
        onPointerDown={startDrag}
        onPointerMove={drag}
        onPointerUp={stopDrag}
        onPointerCancel={stopDrag}
        onDoubleClick={(e) => e.target.closest('button') || setFull(!full)}
      >
        <Icon name={name} size={16} />
        <h2>{title}</h2>
        {/* Stops the press from also bringing the window forward */}
        <div className="signs" onPointerDown={(e) => e.stopPropagation()} onFocus={(e) => e.stopPropagation()}>
          <button onClick={onMinimise} aria-label={`Minimise ${title}`}><Sign name="minimise" /></button>
          <button className="grow" onClick={() => setFull(!full)} aria-label={`${full ? 'Restore' : 'Maximise'} ${title}`}><Sign name={full ? 'restore' : 'maximise'} /></button>
          <button onClick={onClose} aria-label={`Close ${title}`}><Sign name="close" /></button>
        </div>
      </header>
      <div className="window-body" tabIndex={0} role="group" aria-label={`${title} contents`}>
        {children}
      </div>
    </section>
  )
}
