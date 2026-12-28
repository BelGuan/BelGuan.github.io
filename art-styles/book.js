// Draws the three link books opening, as a strip of still poses each. Open
// /art-styles/book.html while archive/photo-work/ps1/receive.cjs is running,
// then call save(). archive/photo-work/ps1/books.py puts them on the site.
import * as THREE from 'three'
import { buildPs1, finish, grain, H as RH, lam, Ps1Painter, W as RW } from './ps1.js'
import scene from '../src/scene-lowpoly.json'

const W = 280, H = 256 // one pose, in drawn pixels. 1 unit = 10 of them
const POSES = [0, 22, 55, 90, 122, 150, 170, 180]
const CW = 12.2, CH = 16.8, PW = 11.5, PH = 15.8, BOARD = 0.35
const V = (...a) => new THREE.Vector3(...a)
const mix = (a, b, t) => a + (b - a) * t

const BOOKS = {
  github: { title: 'GitHub', cover: '#4c6140', dark: '#33432b', sticker: 'frog', tall: 74, line: ['my code', 'lives here'], address: ['github.com/', 'BelGuan'] },
  linkedin: { title: 'LinkedIn', cover: '#a03c33', dark: '#6d2722', sticker: 'bunny', tall: 82, line: ['the', 'grown-up', 'version'], address: ['linkedin.com', '/in/belinda-', 'song-guan'] },
  email: { title: 'Email', cover: '#b98436', dark: '#80591f', sticker: 'cat', tall: 78, line: ['write me', 'a letter'], address: ['guanbelinda1115', '@gmail.com'] },
}

await document.fonts.load('20px "Jersey 15"')
const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h })

// Words with hard edges, like the paper notes in the room
function words(g, text, x, y, size, colour) {
  const c = canvas(W, 40), t = c.getContext('2d')
  t.font = `${size}px "Jersey 15"`
  t.textAlign = 'center'
  t.fillText(text, W / 2, 28)
  const d = t.getImageData(0, 0, W, 40), rgb = [1, 3, 5].map((i) => parseInt(colour.slice(i, i + 2), 16))
  for (let i = 0; i < d.data.length; i += 4) d.data.set([...rgb, d.data[i + 3] > 105 ? 255 : 0], i)
  t.putImageData(d, 0, 0)
  g.drawImage(c, Math.round(x - W / 2), y - 28)
  return t.measureText(text).width
}

// A friend from the room, drawn bigger, with the white edge of a sticker
const room = await buildPs1()
const roomPainter = new Ps1Painter(), painter = new Ps1Painter()
async function sticker(name, tall) {
  const [x, y, w] = scene.wide.at[name]
  const i = Object.assign(new Image(), { src: `/scene-lowpoly/${name}-day.webp` })
  await i.decode()
  const pw = (w / 100) * RW, ph = (pw * i.height) / i.width, px = (x / 100) * RW, py = (y / 100) * RH
  const wide = Math.round((tall * pw) / ph)
  const cut = canvas(wide, tall)
  cut.getContext('2d').drawImage(roomPainter.draw(room, [px, py, px + pw, py + ph], wide, tall, { night: false, show: name }), 0, 0)
  const out = canvas(wide + 8, tall + 8), g = out.getContext('2d')
  for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) if (a * a + b * b < 11) g.drawImage(cut, 4 + a, 4 + b)
  const d = g.getImageData(0, 0, out.width, out.height)
  for (let k = 0; k < d.data.length; k += 4) d.data.set([255, 248, 232, d.data[k + 3] > 100 ? 255 : 0], k)
  g.putImageData(d, 0, 0)
  g.drawImage(cut, 4, 4)
  return out
}

const paper = lam(grain('#f2e8d2', 8, 58))
const edge = lam(grain('#dcc596', 7, 32, (g, w, h) => { g.fillStyle = '#b1966a'; for (let y = 1; y < h; y += 3) g.fillRect(0, y, w, 1) }))
const ribbon = lam(grain('#c8463c', 8, 12))

const face = (points, material, uv = [0, 1, 1, 1, 1, 0, 0, 0]) => {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(points.flat(), 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex([0, 3, 2, 0, 2, 1])
  g.computeVertexNormals()
  const m = new THREE.Mesh(g, material)
  m.castShadow = m.receiveShadow = true
  return m
}
// A stack of pages: dips into the spine, swells, then falls to the edge. s says
// which way is up.
function pages(thick, swell, s) {
  const o = new THREE.Group(), N = 6
  const z = (u) => s * (thick * (1 - 0.75 * swell * Math.exp(-u * 9)) + swell * 0.95 * Math.sin(Math.min(1, u * 1.25) * Math.PI) ** 1.4)
  for (let i = 0; i < N; i++) {
    const a = i / N, b = (i + 1) / N, x0 = a * PW, x1 = b * PW, t = PH / 2
    o.add(face([[x0, t, z(a)], [x1, t, z(b)], [x1, -t, z(b)], [x0, -t, z(a)]], paper, [a, 1, b, 1, b, 0, a, 0]))
    for (const y of [t, -t]) o.add(face([[x0, y, z(a)], [x1, y, z(b)], [x1, y, 0], [x0, y, 0]], edge, [a, 1, b, 1, b, 0, a, 0]))
  }
  o.add(face([[PW, PH / 2, z(1)], [PW, -PH / 2, z(1)], [PW, -PH / 2, 0], [PW, PH / 2, 0]], edge))
  return o
}

function build(book, degrees) {
  const t = degrees / 180, sc = new THREE.Scene(), all = new THREE.Group()
  const plain = lam(grain(book.cover, 9, 40)), dark = lam(grain(book.dark, 7, 24))
  const front = lam(grain(book.cover, 9, 122, (g, w, h) => {
    g.fillStyle = book.dark
    g.fillRect(0, 0, 7, h)
    g.strokeStyle = '#f0cf8a'
    g.strokeRect(12.5, 6.5, w - 19, h - 13)
    g.strokeRect(15.5, 9.5, w - 25, h - 19)
    g.fillStyle = '#f0cf8a' // brass corners
    for (const [x, y, a, b] of [[w, 0, -1, 1], [w, h, -1, -1]]) g.beginPath(), g.moveTo(x, y), g.lineTo(x + 20 * a, y), g.lineTo(x, y + 20 * b), g.fill()
    words(g, book.title, w / 2 + 3, 74, 31, '#fff0cf')
    g.fillStyle = '#f0cf8a'
    g.fillRect(w / 2 - 15, 86, 36, 2)
    for (const [x, y, s] of [[0, 104, 9]]) g.beginPath(), g.moveTo(w / 2 + 3 + x, y - s), g.lineTo(w / 2 + 3 + s, y), g.lineTo(w / 2 + 3, y + s), g.lineTo(w / 2 + 3 - s, y), g.fill()
  }, 168))
  const board = (outside) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(CW, CH, BOARD), [dark, dark, dark, dark, outside, plain])
    m.position.x = CW / 2
    m.castShadow = m.receiveShadow = true
    return m
  }
  const right = mix(1.9, 1.05, t), left = mix(0.05, 0.95, t), swell = Math.max(0, t * 1.5 - 0.5)
  const back = board(plain)
  back.position.z = BOARD / 2
  const block = pages(right, swell, 1)
  block.position.z = BOARD
  const hinge = new THREE.Group()
  hinge.position.z = mix(right + BOARD + 0.05, BOARD, t)
  hinge.rotation.y = -t * Math.PI
  const lid = board(front)
  lid.position.z = BOARD / 2
  hinge.add(lid, pages(left, swell, -1))
  // The spine, seen from the side while the book is shut
  const spine = new THREE.Mesh(new THREE.BoxGeometry(0.5, CH, mix(right + 2 * BOARD, BOARD, t)), dark)
  spine.position.z = spine.geometry.parameters.depth / 2
  all.add(back, block, hinge, spine)
  // One page still in the air
  if (degrees > 40 && degrees < 175) {
    const a = t * 0.72 * Math.PI, N = 5
    const at = (u) => { const b = a + (u - 0.5) * 0.5; return [Math.cos(b) * PW * u, BOARD + right + Math.sin(b) * PW * u] }
    for (let i = 0; i < N; i++) {
      const [x0, z0] = at(i / N), [x1, z1] = at((i + 1) / N), y = PH / 2
      all.add(face([[x0, y, z0], [x1, y, z1], [x1, -y, z1], [x0, -y, z0]], paper))
    }
  }
  // Bookmark
  const y = -PH / 2, z = BOARD + right * 0.5
  all.add(face([[6.8, y, z], [7.8, y, z], [7.9, y - 1.9, z + 0.5], [6.9, y - 1.5, z + 0.5]], ribbon))
  all.position.x = mix(-CW / 2, 0, Math.min(1, t * 1.3))
  all.rotation.x = -0.2
  sc.add(all, new THREE.AmbientLight('#c3a4b8', 1.6))
  const sun = new THREE.DirectionalLight('#ffe6c2', 2.15)
  sun.position.set(-14, 16, 26)
  sun.castShadow = true
  sun.shadow.mapSize.set(512, 512)
  sun.shadow.bias = -0.003
  sun.shadow.normalBias = 0.06
  Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, near: 1, far: 70 })
  sc.add(sun)
  return sc
}

const FOV = 16, eye = new THREE.PerspectiveCamera(FOV, W / H, 1, 300)
eye.position.set(0, 0, H / 20 / Math.tan((FOV / 2) * Math.PI / 180))
eye.lookAt(V(0, 0, 0))

const strips = {}, T = 22 // the first drawn row of an open book, less a bit
for (const [name, book] of Object.entries(BOOKS)) {
  const c = canvas(W * POSES.length, H), g = c.getContext('2d')
  POSES.forEach((degrees, i) => {
    const sc = build(book, degrees)
    g.drawImage(painter.draw({ setup() {}, scene: sc, frame: () => eye }, null, W, H, {}), i * W, 0)
  })
  // What the open pages say
  const x = W * (POSES.length - 1) + W / 2
  const s = await sticker(book.sticker, book.tall)
  g.fillStyle = '#6b4a3c55'
  g.drawImage(s, Math.round(x - 60 - s.width / 2), T + 40)
  words(g, book.title, x - 60, T + 156, 28, '#4a2e26')
  book.line.forEach((l, i) => words(g, l, x + 60, T + 80 - book.line.length * 6 + i * 17, 21, '#4a2e26'))
  g.fillStyle = '#c99a5a'
  for (let i = -3; i <= 3; i++) g.fillRect(x + 59 + i * 7, T + 109 - (i % 2 ? 2 : 0), 3, 2)
  book.address.forEach((l, i) => {
    const w = Math.round(words(g, l, x + 60, T + 131 + i * 17, 16, '#a5302a'))
    g.fillStyle = '#a5302a'
    g.fillRect(Math.round(x + 60 - w / 2), T + 134 + i * 17, w, 1)
  })
  // A sticky note on the corner of the page, for closing the book
  g.fillStyle = '#6b4a3c66'
  g.fillRect(x + 76, 42, 44, 23)
  g.drawImage(grain('#f0cf5a', 8, 44, (n, w) => { n.fillStyle = '#dcb845'; n.fillRect(0, 0, w, 4) }, 23).image, x + 74, 40)
  words(g, 'close', x + 96, 57, 18, '#422e26')
  strips[name] = c
  document.querySelector('#o').append(c)
}
window.save = async () => {
  for (const [n, c] of Object.entries(strips)) await fetch(`http://127.0.0.1:5199/open-${n}-night.png`, { method: 'POST', body: await new Promise((r) => c.toBlob(r)) })
  await fetch('http://127.0.0.1:5199/scene.json', { method: 'POST', body: '{}' })
  return 'saved'
}
window.ready = true
