import { useEffect, useRef, useState } from 'react'

export default function Window({ title, slot, z, onClose, onFocus, children }) {
  const ref = useRef(null)
  const grab = useRef(null)
  const [pos, setPos] = useState(null) // null until dragged, so CSS places it

  // Keyboard and screen reader users land in the window they just opened.
  useEffect(() => ref.current.focus({ preventScroll: true }), [])

  function startDrag(e) {
    if (e.button !== 0 || e.target.closest('button')) return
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
      className={`window slot-${slot}`}
      style={{ ...pos, zIndex: z }}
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
      >
        <h2>{title}</h2>
        <button onClick={onClose} aria-label={`Close ${title}`}>
          <svg viewBox="0 0 7 7" width="14" height="14" shapeRendering="crispEdges" aria-hidden="true">
            <path fill="currentColor" d="M0 0h1v1H0zM1 1h1v1H1zM2 2h1v1H2zM3 3h1v1H3zM4 4h1v1H4zM5 5h1v1H5zM6 6h1v1H6zM6 0h1v1H6zM5 1h1v1H5zM4 2h1v1H4zM2 4h1v1H2zM1 5h1v1H1zM0 6h1v1H0z" />
          </svg>
        </button>
      </header>
      <div className="window-body" tabIndex={0} role="group" aria-label={`${title} contents`}>
        {children}
      </div>
    </section>
  )
}
