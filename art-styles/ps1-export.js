// Draws every picture the site needs. Open /art-styles/ps1.html while
// archive/photo-work/ps1/receive.cjs is running, then call save().
import { buildPs1, Ps1Painter, W, H } from './ps1.js'
export const STEP = 3 // one drawn pixel = 3 photo pixels
const WIDE = [-1251, 0, 3903, H] // more room on both sides, for when you roll back
const TALL = [504, 0, 2388, H]
const SPRITES = ['clock', 'radio', 'computer', 'brushes', 'plant', 'lamp', 'cat', 'frog', 'bunny', 'book-github', 'book-linkedin', 'book-email', 'camera-box', 'camera-folding', 'camera-polaroid']
const room = await buildPs1()
const painter = new Ps1Painter()
const copy = (c, x = 0, y = 0, w = c.width, h = c.height) => {
  const o = Object.assign(document.createElement('canvas'), { width: w, height: h })
  o.getContext('2d').drawImage(c, -x, -y)
  return o
}
const full = (o) => painter.draw(room, [0, 0, W, H], W / STEP, H / STEP, o)

window.all = () => {
  const out = {}, meta = { wide: { at: {} }, tall: { at: {} } }, spot = {}
  for (const night of [false, true]) {
    const l = night ? 'night' : 'day'
    out[`wide-${l}`] = copy(painter.draw(room, WIDE, (WIDE[2] - WIDE[0]) / STEP, H / STEP, { night, show: 'room' }))
    out[`tall-${l}`] = copy(painter.draw(room, TALL, (TALL[2] - TALL[0]) / STEP, H / STEP, { night, tall: true, show: 'room' }))
    for (const n of SPRITES) {
      const c = copy(full({ night, show: n }))
      if (!spot[n]) {
        const d = c.getContext('2d').getImageData(0, 0, c.width, c.height)
        let b = [1e9, 1e9, 0, 0]
        for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d.data[(y * c.width + x) * 4 + 3]) b = [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x + 1), Math.max(b[3], y + 1)]
        spot[n] = b
      }
      const [a, b, x, y] = spot[n]
      out[`${n}-${l}`] = copy(c, a, b, x - a, y - b)
    }
  }
  const put = (n, x, y, w) => {
    const [dx, dy] = room.MOVED[n] ?? [0, 0]
    meta.wide.at[n] = [(x / W) * 100, (y / H) * 100, (w / W) * 100].map((v) => +v.toFixed(3))
    const tw = TALL[2] - TALL[0]
    meta.tall.at[n] = [((x + dx - TALL[0]) / tw) * 100, ((y + dy) / H) * 100, (w / tw) * 100].map((v) => +v.toFixed(3))
  }
  for (const n of SPRITES) put(n, spot[n][0] * STEP, spot[n][1] * STEP, (spot[n][2] - spot[n][0]) * STEP)
  // Parts of things, in % of their own picture
  const inside = (n, part) => {
    const s = spot[n].map((v) => v * STEP), b = room.box(n, part)
    const w = s[2] - s[0], h = s[3] - s[1]
    return [((b[0] - s[0]) / w) * 100, ((b[1] - s[1]) / h) * 100, ((b[2] - b[0]) / w) * 100, ((b[3] - b[1]) / h) * 100].map((v) => +v.toFixed(2))
  }
  meta.parts = { dial: inside('clock', 'dial'), lit: inside('radio', 'lit'), glass: inside('computer', 'glass') }
  return { out, meta }
}
// Everything together, to look at
window.look = (night, area = [0, 0, W, H], z = 1) => {
  const w = Math.round((area[2] - area[0]) / STEP), h = Math.round((area[3] - area[1]) / STEP)
  const o = Object.assign(document.createElement('canvas'), { width: w, height: h })
  const g = o.getContext('2d')
  for (const show of ['room', 'clock', 'plant', 'brushes', 'computer', 'radio', 'lamp', 'cat', 'frog', 'bunny', 'book-github', 'book-linkedin', 'book-email', 'camera-box', 'camera-folding', 'camera-polaroid']) g.drawImage(painter.draw(room, area, w, h, { night, show }), 0, 0)
  o.style.width = w * z + 'px'
  document.querySelector('#o').replaceChildren(o)
}
window.save = async () => {
  const { out, meta } = window.all()
  for (const [n, c] of Object.entries(out)) await fetch(`http://127.0.0.1:5199/${n}.png`, { method: 'POST', body: await new Promise((r) => c.toBlob(r)) })
  await fetch('http://127.0.0.1:5199/scene.json', { method: 'POST', body: JSON.stringify(meta) })
  return Object.keys(out).length
}
window.look(true)
window.ready = true
