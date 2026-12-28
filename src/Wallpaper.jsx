import { useEffect, useRef, useState } from 'react'
import { wallpaper } from './content.js'
import { drawDithered, PLACE } from './dither.js'

// The reveal: you arrive on chunky pixels in few colours, they get finer, then
// they fade away to show the full-colour original. Any click or key skips it.
const PIXEL_SIZES = [12, 7, 4, 2]
const STEP_MS = 330
const FADE_MS = 500

export default function Wallpaper({ replay }) {
  const imgRef = useRef(null)
  const canvasRef = useRef(null)
  const [loaded, setLoaded] = useState(false)
  const [phase, setPhase] = useState('waiting') // waiting, pixels, fading, done

  useEffect(() => {
    if (!loaded) return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setPhase('done')
      return
    }
    const timers = []
    const finish = () => {
      timers.forEach(clearTimeout)
      setPhase('done')
    }
    setPhase('pixels')
    PIXEL_SIZES.forEach((size, i) =>
      timers.push(setTimeout(() => drawDithered(canvasRef.current, imgRef.current, size), i * STEP_MS)),
    )
    const end = PIXEL_SIZES.length * STEP_MS
    timers.push(setTimeout(() => setPhase('fading'), end))
    timers.push(setTimeout(finish, end + FADE_MS))

    addEventListener('pointerdown', finish)
    addEventListener('keydown', finish)
    return () => {
      timers.forEach(clearTimeout)
      removeEventListener('pointerdown', finish)
      removeEventListener('keydown', finish)
    }
  }, [loaded, replay])

  return (
    <div className={`wallpaper ${phase}`} aria-hidden="true">
      <img ref={imgRef} src={wallpaper} style={{ objectPosition: PLACE.map((n) => `${n * 100}%`).join(' ') }} alt="" onLoad={() => setLoaded(true)} />
      <canvas ref={canvasRef} />
    </div>
  )
}
