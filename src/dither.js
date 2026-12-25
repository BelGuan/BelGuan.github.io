// Two-colour ordered dithering: each pixel is compared with a repeating 4x4
// grid of thresholds, which turns shades of grey into patterns of dots.
const DARK = [42, 36, 64]
const LIGHT = [251, 220, 159]
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]

export function drawDithered(canvas, img, pixelSize) {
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
    d.set(brightness > threshold ? LIGHT : DARK, i)
  }
  ctx.putImageData(image, 0, 0)
}
