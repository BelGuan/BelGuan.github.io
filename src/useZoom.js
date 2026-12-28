import { useEffect } from 'react'
import { rollChair } from './sound.js'

const MAX = 3

// How far back the chair starts, where the picture is big enough to allow it.
// 1 is the room filling the window's width.
const HOME = 0.78
const FURTHEST = 0.7 // and how far back it can roll

// Scroll, pinch or press + and - to roll your chair closer or further back, and
// 0 to return. The spot under the pointer stays put. Drag to look around.
export function useZoom(viewRef) {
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

    // The picture may be wider than the room, and always covers the window
    const picture = room.querySelector('.backdrop')
    const furthest = () => Math.min(1, Math.max(FURTHEST, view.clientWidth / picture.offsetWidth, view.clientHeight / picture.offsetHeight))
    const keepInside = () => {
      const w = view.clientWidth
      const h = view.clientHeight
      goal.z = Math.max(furthest(), goal.z)
      const left = (w - room.offsetWidth) / 2 + picture.offsetLeft
      const top = room.offsetTop
      goal.x = Math.max(w - (left + picture.offsetWidth) * goal.z, Math.min(-left * goal.z, goal.x))
      goal.y = Math.max(h - (top + picture.offsetHeight) * goal.z, Math.min(-top * goal.z, goal.y))
    }
    const goHome = () => {
      goal.z = Math.max(furthest(), HOME)
      goal.x = (view.clientWidth * (1 - goal.z)) / 2
      goal.y = view.clientHeight * (1 - goal.z)
      keepInside()
    }
    const show = () => (view.style.transform = now.z === 1 && !now.x && !now.y ? '' : `translate(${now.x}px, ${now.y}px) scale(${now.z})`)
    let moved = false

    const tick = (time) => {
      const dt = Math.min(0.05, (time - last) / 1000 || 0.016)
      last = time
      const ease = calm.matches ? 1 : 1 - Math.exp(-dt * 6)
      const before = now.z
      for (const k of ['z', 'x', 'y']) now[k] += (goal[k] - now[k]) * ease
      const done = Math.abs(goal.z - now.z) < 0.001 && Math.hypot(goal.x - now.x, goal.y - now.y) < 0.3
      if (done) Object.assign(now, goal)
      show()
      rollChair(done ? 0 : Math.min(1, Math.abs(now.z - before) / before / dt / 1.6))
      frame = done ? 0 : requestAnimationFrame(tick)
    }
    const move = () => {
      moved = true
      keepInside()
      if (frame) return
      last = performance.now()
      frame = requestAnimationFrame(tick)
    }

    const zoomBy = (factor, px, py) => {
      const z = Math.max(furthest(), Math.min(MAX, goal.z * factor))
      goal.x = px - ((px - goal.x) * z) / goal.z
      goal.y = py - ((py - goal.y) * z) / goal.z
      goal.z = z
      if (z === 1) goal.x = goal.y = 0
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
      if (e.key === '0') return goHome(), move()
      const step = { '+': 1.3, '=': 1.3, '-': 1 / 1.3 }[e.key]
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

    // Until you roll the chair yourself, a new window size starts afresh
    const onResize = () => {
      if (moved) return move()
      goHome()
      Object.assign(now, goal)
      show()
    }
    onResize()

    view.addEventListener('wheel', onWheel, { passive: false })
    view.addEventListener('pointerdown', onDown)
    view.addEventListener('click', onClick, true)
    addEventListener('pointermove', onMove)
    addEventListener('pointerup', onUp)
    addEventListener('pointercancel', onUp)
    addEventListener('keydown', onKey)
    addEventListener('resize', onResize)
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
      removeEventListener('resize', onResize)
    }
  }, [])
}
