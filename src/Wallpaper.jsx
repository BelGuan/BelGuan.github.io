import { useEffect, useRef, useState } from 'react'
import { wallpaper } from './content.js'

// The reveal: the drawing starts as chunky two-colour pixels, the pixels get
// finer, then they fade away to show the full-colour original.
const DARK = [42, 36, 64]
const LIGHT = [251, 220, 159]
const PIXEL_SIZES = [12, 7, 4, 2]
const STEP_MS = 330
const FADE_MS = 500

// Ordered dithering: each pixel is compared with a repeating 4x4 grid of
// thresholds, which turns shades of grey into patterns of dots.
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]

function drawDithered(canvas, img, pixelSize) {
  const w = Math.max(1, Math.ceil(canvas.clientWidth / pixelSize))
  const h = Math.max(1, Math.ceil(canvas.clientHeight / pixelSize))
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d', { willReadFrequently: true })

  // Same crop as CSS object-fit: cover
  const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight)
  const iw = img.naturalWidth * scale
  const ih = img.naturalHeight * scale
  ctx.drawImage(img, (w - iw) / 2, (h - ih) / 2, iw, ih)

  const image = ctx.getImageData(0, 0, w, h)
  const d = image.data
  for (let i = 0; i < d.length; i += 4) {
    const x = (i / 4) % w
    const y = Math.floor(i / 4 / w)
    const brightness = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]
    const threshold = ((BAYER[(y % 4) * 4 + (x % 4)] + 0.5) / 16) * 200 + 28
    const colour = brightness > threshold ? LIGHT : DARK
    d[i] = colour[0]
    d[i + 1] = colour[1]
    d[i + 2] = colour[2]
    d[i + 3] = 255
  }
  ctx.putImageData(image, 0, 0)
}

// Changing `replay` plays the reveal again, even with the once-per-visit rule.
export default function Wallpaper({ replay }) {
  const imgRef = useRef(null)
  const canvasRef = useRef(null)
  const [loaded, setLoaded] = useState(false)
  const [phase, setPhase] = useState('waiting') // waiting, pixels, fading, done

  useEffect(() => {
    if (!loaded) return
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    const seen = sessionStorage.getItem('seen-reveal')
    if (calm || (seen && !replay)) {
      setPhase('done')
      return
    }

    const timers = []
    const finish = () => {
      timers.forEach(clearTimeout)
      sessionStorage.setItem('seen-reveal', '1')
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
      <img ref={imgRef} src={wallpaper} alt="" onLoad={() => setLoaded(true)} />
      <canvas ref={canvasRef} />
    </div>
  )
}
