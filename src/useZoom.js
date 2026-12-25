import { useEffect } from 'react'
import { rollChair } from './sound.js'

const MAX = 3

// Scroll, pinch or press + and - to pull your chair up to the desk. The spot
// under the pointer stays put. Drag to look around. Zoomed all the way out,
// everything returns to where it started.
export function useZoom(viewRef, onFirstZoom) {
  useEffect(() => {
    const view = viewRef.current
    const room = view.querySelector('.room')
    const calm = matchMedia('(prefers-reduced-motion: reduce)')
    const goal = { z: 1, x: 0, y: 0 }
    const now = { ...goal }
    const fingers = new Map()
    let frame = 0
    let last = 0
    let dragged = false
    let start = null

    // The room always covers the window
    const keepInside = () => {
      const w = view.clientWidth
      const h = view.clientHeight
      const left = (w - room.offsetWidth) / 2
      const top = h - room.offsetHeight
      goal.x = Math.max(w - (left + room.offsetWidth) * goal.z, Math.min(-left * goal.z, goal.x))
      goal.y = Math.max(h - (top + room.offsetHeight) * goal.z, Math.min(-top * goal.z, goal.y))
    }

    const tick = (time) => {
      const dt = Math.min(0.05, (time - last) / 1000 || 0.016)
      last = time
      const ease = calm.matches ? 1 : 1 - Math.exp(-dt * 6)
      const before = now.z
      for (const k of ['z', 'x', 'y']) now[k] += (goal[k] - now[k]) * ease
      const done = Math.abs(goal.z - now.z) < 0.001 && Math.hypot(goal.x - now.x, goal.y - now.y) < 0.3
      if (done) Object.assign(now, goal)
      view.style.transform = now.z === 1 && !now.x && !now.y ? '' : `translate(${now.x}px, ${now.y}px) scale(${now.z})`
      rollChair(done ? 0 : Math.min(1, Math.abs(now.z - before) / before / dt / 1.6))
      frame = done ? 0 : requestAnimationFrame(tick)
    }
    const move = () => {
      keepInside()
      if (frame) return
      last = performance.now()
      frame = requestAnimationFrame(tick)
    }

    const zoomBy = (factor, px, py) => {
      const z = Math.max(1, Math.min(MAX, goal.z * factor))
      goal.x = px - ((px - goal.x) * z) / goal.z
      goal.y = py - ((py - goal.y) * z) / goal.z
      goal.z = z
      if (z === 1) goal.x = goal.y = 0
      if (z > 1.05) onFirstZoom()
      move()
    }

    const onWheel = (e) => {
      e.preventDefault()
      const lines = e.deltaMode === 1 ? 16 : 1
      const amount = Math.max(-150, Math.min(150, e.deltaY * lines))
      zoomBy(Math.exp(-amount * (e.ctrlKey ? 0.01 : 0.0016)), e.clientX, e.clientY)
    }

    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const step = { '+': 1.3, '=': 1.3, '-': 1 / 1.3, 0: 0.01 }[e.key]
      if (!step) return
      const r = view.querySelector('.at-computer').getBoundingClientRect()
      zoomBy(step, r.left + r.width / 2, r.top + r.height / 2)
    }

    const onDown = (e) => {
      if (e.button) return
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (fingers.size === 1) {
        dragged = false
        start = { x: e.clientX, y: e.clientY }
      }
    }
    const onMove = (e) => {
      const finger = fingers.get(e.pointerId)
      if (!finger) return
      const others = [...fingers].filter(([id]) => id !== e.pointerId).map(([, f]) => f)
      if (others.length) {
        const [o] = others
        const was = Math.hypot(finger.x - o.x, finger.y - o.y)
        const is = Math.hypot(e.clientX - o.x, e.clientY - o.y)
        dragged = true
        if (was > 10) zoomBy(is / was, (e.clientX + o.x) / 2, (e.clientY + o.y) / 2)
      } else {
        if (!dragged && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 6) return
        dragged = true
        view.classList.add('dragging')
        goal.x += e.clientX - finger.x
        goal.y += e.clientY - finger.y
        move()
      }
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    }
    const onUp = (e) => {
      fingers.delete(e.pointerId)
      view.classList.remove('dragging')
    }
    // Letting go after a drag should not also click what is under the pointer
    const onClick = (e) => {
      if (!dragged || !e.detail) return
      e.preventDefault()
      e.stopPropagation()
      dragged = false
    }

    view.addEventListener('wheel', onWheel, { passive: false })
    view.addEventListener('pointerdown', onDown)
    view.addEventListener('click', onClick, true)
    addEventListener('pointermove', onMove)
    addEventListener('pointerup', onUp)
    addEventListener('pointercancel', onUp)
    addEventListener('keydown', onKey)
    addEventListener('resize', move)
    return () => {
      cancelAnimationFrame(frame)
      rollChair(0)
      view.removeEventListener('wheel', onWheel)
      view.removeEventListener('pointerdown', onDown)
      view.removeEventListener('click', onClick, true)
      removeEventListener('pointermove', onMove)
      removeEventListener('pointerup', onUp)
      removeEventListener('pointercancel', onUp)
      removeEventListener('keydown', onKey)
      removeEventListener('resize', move)
    }
  }, [])
}
