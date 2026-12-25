import { useState } from 'react'

// The things around the computer that are not folders. Each one still does something.
const WALLS = ['#dfa39b', '#a9bba0', '#e6c583', '#93aebf']

function Bit({ name, src = name, label, onClick, className = '' }) {
  const [hops, setHops] = useState(0)
  return (
    <button
      className={`bit at-${name} ${className}`}
      aria-label={label}
      title={label}
      onClick={() => {
        setHops(hops + 1)
        onClick?.()
      }}
    >
      <img key={hops} className={hops ? 'hop' : ''} src={`/room/${src}.webp`} alt="" draggable="false" />
    </button>
  )
}

// A plant grows a little each time it is watered, then settles back down.
function Plant({ name, label }) {
  const [water, setWater] = useState(0)
  return (
    <span className="plant" style={{ '--grow': 1 + (water % 5) * 0.05 }}>
      <Bit name={name} label={label} onClick={() => setWater(water + 1)} />
    </span>
  )
}

export function useRoom() {
  const [wall, setWall] = useState(0)
  const [night, setNight] = useState(false)
  return {
    night,
    style: { '--wall': WALLS[wall] },
    paint: () => setWall((wall + 1) % WALLS.length),
    toggleNight: () => setNight(!night),
  }
}

export function Wall() {
  return (
    <>
      <div className="wall" />
      <div className="desktop-wood" />
      <Plant name="vine" label="Water the trailing plant" />
    </>
  )
}

export function Bits({ night, paint, toggleNight }) {
  return (
    <>
      <Bit name="window" label={night ? 'Window: make it day' : 'Window: make it night'} onClick={toggleNight} />
      <Bit name="lamp" label={night ? 'Turn the lamp off' : 'Turn the lamp on'} onClick={toggleNight} />
      <Plant name="zz" label="Water the tall plant" />
      <Plant name="bushy" label="Water the bushy plant" />
      <Bit name="mugs" label="Mugs" />
      <Bit name="brushes" label="Jar of brushes: repaint the wall" onClick={paint} />
      <Bit name="tin" label="Paint tin: repaint the wall" onClick={paint} />
      <Bit name="brush-fan" label="Brush: repaint the wall" onClick={paint} />
      <Bit name="brush-round" label="Brush: repaint the wall" onClick={paint} />
      <Bit name="brush-flat" label="Brush: repaint the wall" onClick={paint} />
      <Bit name="pencils" label="Pencils" />
    </>
  )
}
