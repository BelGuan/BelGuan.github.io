// Ordered dithering down to 64 colours: each pixel is nudged by a repeating 4x4
// grid before rounding, which turns in-between colours into patterns of dots.
const STEP = 85

// Which part of the wallpaper stays in view when it doesn't fit: across, down.
// To the right, where the frog and the bunny sit.
export const PLACE = [0.7, 0.5]

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]

export function drawDithered(canvas, img, pixelSize) {
  const w = Math.max(1, Math.ceil(canvas.clientWidth / pixelSize))
  const h = Math.max(1, Math.ceil(canvas.clientHeight / pixelSize))
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d', { willReadFrequently: true })

  // The same crop as the finished picture (object-fit: cover, at PLACE), so
  // nothing moves when one fades into the other
  const { clientWidth: cw, clientHeight: ch } = canvas
  const scale = Math.max(cw / img.naturalWidth, ch / img.naturalHeight)
  const iw = img.naturalWidth * scale
  const ih = img.naturalHeight * scale
  ctx.setTransform(w / cw, 0, 0, h / ch, 0, 0)
  ctx.drawImage(img, (cw - iw) * PLACE[0], (ch - ih) * PLACE[1], iw, ih)

  const image = ctx.getImageData(0, 0, w, h)
  const d = image.data
  for (let i = 0; i < d.length; i += 4) {
    const x = (i / 4) % w
    const y = Math.floor(i / 4 / w)
    const nudge = (BAYER[(y % 4) * 4 + (x % 4)] + 0.5) / 16 - 0.5
    for (let c = i; c < i + 3; c++) d[c] = Math.round(d[c] / STEP + nudge) * STEP
  }
  ctx.putImageData(image, 0, 0)
}
