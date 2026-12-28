import { useEffect, useState } from 'react'

// Lines up with the photo: these are the pixels of the clock cut-out, with the
// middle of the dial at MIDDLE.
const SIZE = [870, 1349]
const MIDDLE = [432, 863]

const RADIUS = 392
// Stretches the drawing so its middle and radius land on another dial
function fit([left, top, width, height]) {
  const sx = width / 2 / RADIUS, sy = height / 2 / RADIUS
  return {
    inset: 'auto',
    left: `${left + width / 2 - MIDDLE[0] * sx}%`,
    top: `${top + height / 2 - MIDDLE[1] * sy}%`,
    width: `${SIZE[0] * sx}%`,
    height: `${SIZE[1] * sy}%`,
  }
}

export function useNow() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    let timer
    const tick = () => {
      setNow(new Date())
      timer = setTimeout(tick, 1000 - (Date.now() % 1000)) // on the second, every second
    }
    tick()
    return () => clearTimeout(timer)
  }, [])
  return now
}

export const timeText = (now) => now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })

// The hands of the alarm clock, showing the visitor's own time
// dial: where the face is, in % of the clock's picture, if it isn't the photo
export function ClockHands({ now, dial }) {
  const seconds = now.getSeconds()
  const minutes = now.getMinutes() + seconds / 60
  const hours = (now.getHours() % 12) + minutes / 60
  const turn = (degrees) => `translate(${MIDDLE}) rotate(${degrees})`
  return (
    <svg className="hands" viewBox={`0 0 ${SIZE.join(' ')}`} style={dial && fit(dial)} aria-hidden="true">
      <g className="hand" transform={turn(hours * 30)}>
        <path d="M-8 30V-118C-30-134-30-158 0-206 30-158 30-134 8-118V30z" />
      </g>
      <g className="hand" transform={turn(minutes * 6)}>
        <path d="M-7 42V-196C-24-212-22-238 0-306 22-238 24-212 7-196V42z" />
      </g>
      <g className="hand second" transform={turn(seconds * 6)}>
        <path d="M-4 74V-318H4V74z" />
      </g>
      <circle cx={MIDDLE[0]} cy={MIDDLE[1]} r="33" />
    </svg>
  )
}
