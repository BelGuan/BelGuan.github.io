// The room as vintage low poly: a real 3D scene with few triangles, small
// grainy textures cut from the room's own photos, and no smoothing anywhere.
// Everything is placed by its pixel in the 2652 x 2736 room photo, plus a depth.
import * as THREE from 'three'

export { finish, grain, lam }
export const W = 2652, H = 2736
const D = 45 // from the eye to the wall
const EYE = { x: W / 200, y: (H - 1450) / 100 }
const { PI, sin, cos, abs, max, min, round, random: _ } = Math
let seed = 11
const rnd = (a = 0, b = 1) => a + (b - a) * ((seed = (seed * 16807) % 2147483647) / 2147483647)
const V = (...a) => new THREE.Vector3(...a)
const k = (z) => (D - z) / D
const P = (px, py, z = 0) => V(EYE.x + (px / 100 - EYE.x) * k(z), EYE.y + ((H - py) / 100 - EYE.y) * k(z), z)
const S = (z) => k(z) / 100 // size of one photo pixel at that depth

// ---------- textures ----------
const load = (src) => new Promise((ok, no) => Object.assign(new Image(), { src, onload() { ok(this) }, onerror: no }))
async function pixels(src) {
  const i = await load(src)
  const c = Object.assign(document.createElement('canvas'), { width: i.width, height: i.height })
  const g = c.getContext('2d', { willReadFrequently: true })
  g.drawImage(i, 0, 0)
  return g.getImageData(0, 0, i.width, i.height)
}
let src = {}
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]

function finish(c, repeat) {
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.magFilter = t.minFilter = THREE.NearestFilter
  t.generateMipmaps = false
  if (repeat) (t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping), t.repeat.set(...repeat)
  return t
}
// Cuts four corners out of a photo into a tiny picture
function cut(q, w, h, { from = 'room', light = 1.45, sat = 1.12, noise = 9, repeat, draw } = {}) {
  const s = src[from]
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h })
  const g = c.getContext('2d')
  const o = g.createImageData(w, h)
  const N = 4
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    let r = [0, 0, 0], a = 0
    for (let n = 0; n < N * N; n++) {
      const u = (i + ((n % N) + 0.5) / N) / w, v = (j + (((n / N) | 0) + 0.5) / N) / h
      const at = (d) => (q[0][d] * (1 - u) + q[1][d] * u) * (1 - v) + (q[3][d] * (1 - u) + q[2][d] * u) * v
      const x = min(s.width - 1, max(0, at(0) | 0)), y = min(s.height - 1, max(0, at(1) | 0))
      const p = (y * s.width + x) * 4, A = s.data[p + 3] / 255
      for (let b = 0; b < 3; b++) r[b] += s.data[p + b] * A
      a += A
    }
    const f = rnd(-noise, noise), m = r.map((x) => (x / max(a, 0.01)) * light), l = (m[0] + m[1] + m[2]) / 3
    m.forEach((x, b) => (o.data[(j * w + i) * 4 + b] = l + (x - l) * sat + f))
    o.data[(j * w + i) * 4 + 3] = 255
  }
  g.putImageData(o, 0, 0)
  draw?.(g, w, h)
  return finish(c, repeat)
}
// A plain colour with the same grain
function grain(hex, amp = 13, size = 24, draw, h = size) {
  const c = Object.assign(document.createElement('canvas'), { width: size, height: h })
  const g = c.getContext('2d')
  const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
  g.fillStyle = hex
  g.fillRect(0, 0, size, h)
  draw?.(g, size, h)
  const o = g.getImageData(0, 0, size, h)
  for (let i = 0; i < o.data.length; i += 4) {
    const f = rnd(-amp, amp)
    for (let b = 0; b < 3; b++) o.data[i + b] += f
  }
  g.putImageData(o, 0, 0)
  return finish(c)
}
const cache = {}
const lam = (map, more) => new THREE.MeshLambertMaterial({ map, flatShading: true, side: THREE.DoubleSide, ...more })
const col = (hex, amp) => (cache[hex] ??= lam(grain(hex, amp)))
const glow = (hex, p = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(p) })

// ---------- scene ----------
export async function buildPs1() {
  const names = ['wide', 'computer', 'radio', 'clock', 'plant', 'brushes', 'lamp']
  const got = await Promise.all(names.map((n) => pixels(`/scene/${n}-day.webp`)))
  names.forEach((n, i) => (src[n === 'wide' ? 'room' : n] = got[i]))
  const font = new FontFace('Jersey 15', 'url(/node_modules/@fontsource/jersey-15/files/jersey-15-latin-400-normal.woff2)')
  document.fonts.add(await font.load())

  const scene = new THREE.Scene()
  const parts = {} // things the page can click, drawn on their own
  let into = scene
  const own = (name, fn) => {
    into = parts[name] = new THREE.Group()
    scene.add(into)
    fn()
    into = scene
  }
  const add = (geo, m, p, to = into) => {
    const o = new THREE.Mesh(geo, typeof m === 'string' ? col(m) : m)
    if (p) o.position.copy(p)
    o.castShadow = o.receiveShadow = true
    to.add(o)
    return o
  }
  const mesh = (points, uvs, faces, m) => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(points.flatMap((p) => p.toArray()), 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs.flat(), 2))
    g.setIndex(faces.flat())
    g.computeVertexNormals()
    return add(g, m)
  }
  const quad = (a, b, c, d, m) => mesh([a, b, c, d], [[0, 1], [1, 1], [1, 0], [0, 0]], [[0, 3, 2], [0, 2, 1]], m)
  // A box given by its front face in photo pixels. sides: [right+left, top+bottom]
  const block = (x0, y0, x1, y1, z, deep, front, side = front, top = side, yaw = 0, to = into) => {
    const s = S(z), w = (x1 - x0) * s, h = (y1 - y0) * s
    const c = P((x0 + x1) / 2, (y0 + y1) / 2, z)
    c.z -= deep / 2
    const m = [side, side, top, top, front, side].map((n) => (typeof n === 'string' ? col(n) : n))
    const o = add(new THREE.BoxGeometry(w, h, deep), 'white', c, to)
    o.material = m
    o.rotation.y = yaw
    return o
  }
  const lathe = (px, base, z, prof, m, n = 8, turn = 0) => {
    const s = S(z)
    const geo = new THREE.LatheGeometry(prof.map(([r, h]) => new THREE.Vector2(r * s, h * s)), n)
    const tall = max(...prof.map((p) => p[1])) * s, uv = geo.attributes.uv, pos = geo.attributes.position
    for (let i = 0; i < uv.count; i++) uv.setY(i, pos.getY(i) / tall) // pictures run evenly up the side
    const o = add(geo, m, P(px, base, z))
    o.rotation.y = turn
    return o
  }
  const tube = (pts, r, m, n = 4) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), pts.length * 2, r, n), m)

  // Wall
  const wallTex = cut(rect(30, 30, 210, 240), 48, 48, { light: 1.28, noise: 5, repeat: [9, 9] })
  add(new THREE.PlaneGeometry(60, 60), lam(wallTex), V(EYE.x, EYE.y, 0))

  // Everything flat on the wall keeps its corners from the photo
  let lift = 0.05
  const paper = (q, z = 0, o = {}) => {
    lift += 0.012
    const long = max(abs(q[1][0] - q[0][0]), abs(q[3][1] - q[0][1]))
    const n = o.n ?? min(96, max(28, long / 5.2))
    const w = round((n * abs(q[1][0] - q[0][0])) / long), h = round((n * abs(q[3][1] - q[0][1])) / long)
    const m = lam(cut(o.cut ?? q, max(w, 14), max(h, 14), o))
    const c = q.map(([x, y]) => P(x, y, z + lift))
    c[2].z += 0.16 // corners curl off the wall a little
    c[3].z += 0.1
    return quad(...c, m)
  }
  const tape = (x, y, a, hex, l = 62) => {
    const p = add(new THREE.PlaneGeometry(l / 100, 0.26), hex, P(x, y, 0.62))
    p.rotation.z = a
  }
  paper([[484, 0], [869, 5], [859, 518], [484, 512]])
  paper([[235, 277], [520, 275], [522, 708], [240, 710]])
  paper([[0, 373], [251, 400], [252, 682], [0, 706]])
  paper([[889, 84], [1203, 76], [1212, 541], [902, 549]])
  paper([[1208, 14], [1687, 20], [1683, 346], [1206, 339]])
  paper([[1232, 450], [1412, 440], [1420, 569], [1241, 581]])
  paper([[1470, 373], [1632, 386], [1614, 600], [1452, 586]])
  block(1688, 44, 2080, 628, 0.35, 0.35, '#4a2f22')
  paper(rect(1702, 58, 2066, 614), 0.32)
  paper([[2130, 98], [2375, 108], [2375, 440], [2125, 444]])
  paper([[2049, 46], [2211, 58], [2199, 254], [2037, 243]], 0.35)
  paper([[2350, 278], [2650, 285], [2642, 722], [2342, 714]])
  paper(rect(2443, 752, 2650, 976))
  paper([[272, 1073], [465, 1078], [459, 1339], [268, 1334]])
  paper([[20, 1437], [218, 1462], [216, 1680], [20, 1703]])
  paper([[34, 1828], [212, 1850], [212, 2026], [34, 2026]])
  paper([[270, 1548], [620, 1538], [626, 2030], [276, 2030]])
  paper([[595, 1545], [734, 1560], [732, 1722], [581, 1708]])
  paper([[588, 1760], [740, 1748], [752, 1940], [602, 1952]])
  for (const [x, y, a, c] of [[500, 14, 0.6, '#e9e4d8'], [856, 22, -0.7, '#e9e4d8'], [245, 286, 0.6, '#4f6fb5'], [506, 280, -0.7, '#4f6fb5'], [902, 92, 0.6, '#e59aa0'], [1182, 82, -0.7, '#e59aa0'],
    [1230, 24, 0.6, '#e8b545'], [1668, 26, -0.7, '#e8b545'], [1308, 445, 0.05, '#4f6fb5'], [1550, 378, -0.08, '#e59aa0'], [2130, 50, -0.06, '#e8b545'], [2365, 100, -0.7, '#e9e4d8'], [2360, 284, 0.6, '#5f9a6c'],
    [2636, 282, -0.7, '#5f9a6c'], [2385, 752, 0.6, '#e9e4d8'], [282, 1078, 0.6, '#e9e4d8'], [455, 1080, -0.7, '#e9e4d8'], [280, 1552, 0.6, '#e59aa0'], [664, 1752, 0.05, '#7fb98a']]) tape(x, y, a, c)

  // Pin board
  const oak = lam(cut(rect(1020, 1552, 1900, 1572), 64, 8, { light: 1.6 }))
  const cork = lam(cut(rect(1430, 1880, 1670, 2180), 40, 40, { light: 1.75, sat: 1.25, noise: 14, repeat: [3, 2] }))
  block(1014, 1554, 1905, 2205, 0.3, 0.3, oak)
  block(1036, 1576, 1883, 2183, 0.34, 0.2, cork)
  lift = 0.03
  const pinned = [
    [[1060, 1565], [1255, 1575], [1246, 1865], [1050, 1855]], [[1332, 1546], [1588, 1536], [1597, 1862], [1340, 1868]], [[1208, 1594], [1372, 1572], [1380, 1770], [1216, 1786]], [[1280, 1704], [1396, 1712], [1384, 1970], [1265, 1962]],
    [[1030, 1860], [1195, 1848], [1213, 2052], [1045, 2064]], [[1060, 2060], [1254, 2052], [1247, 2228], [1049, 2222]], [[1582, 1574], [1742, 1584], [1725, 1790], [1560, 1776]], [[1700, 1592], [1893, 1588], [1903, 1884], [1708, 1892]],
    [[1790, 1890], [1902, 1898], [1897, 2022], [1790, 2018]], [[1683, 1905], [1787, 1897], [1798, 2054], [1696, 2062]],
  ]
  pinned.forEach((q) => paper(q, 0.34, { light: 1.6 }))
  const write = (words, size) => (g, w, h) => {
    g.fillStyle = '#4a3a30'
    g.font = `${size}px "Jersey 15"`
    g.textAlign = 'center'
    words.forEach((t, i) => g.fillText(t, w / 2, h * 0.5 + (i - (words.length - 1) / 2) * size * 0.8 + size * 0.3))
  }
  const noteAt = (q, hex, words, size) => quad(...q.map(([x, y], i) => P(x, y, 0.62 + (i > 1 ? 0.2 : 0))), lam(grain(hex, 8, 36, typeof words === 'function' ? words : write(words, size))))
  noteAt([[1692, 1754], [1804, 1745], [1813, 1858], [1702, 1868]], '#f0cf5a', ['water', 'the', 'plants!'], 13)
  noteAt([[1033, 1787], [1122, 1795], [1114, 1884], [1026, 1876]], '#eba1a0', (g) => { g.fillStyle = '#4a3a30'; for (const [x, y, w, h] of [[12, 11, 3, 5], [22, 11, 3, 5], [10, 21, 2, 2], [12, 23, 13, 2], [25, 21, 2, 2]]) g.fillRect(x, y, w, h) })
  for (const [x, y, c] of [[1157, 1583, '#3f66b8'], [1287, 1586, '#c9403a'], [1460, 1556, '#c9403a'], [1656, 1588, '#3f8a5c'], [1794, 1605, '#e0ab35'], [1747, 1753, '#c9403a'], [1078, 1793, '#e0ab35'], [1733, 1912, '#3f66b8'], [1340, 1718, '#3f8a5c'], [1816, 1900, '#e8dcc8']])
    add(new THREE.OctahedronGeometry(0.1), c, P(x, y, 0.78))

  // The same kind of note, stuck on something standing in the room. Its words
  // are bigger and have hard edges, because these ones need to be read.
  const told = (words, size, N = 46, M = N) => { // N x M: its size in drawn pixels
    const c = Object.assign(document.createElement('canvas'), { width: N, height: M })
    const t = c.getContext('2d')
    write(words, size)(t, N, M - (words.at(-1) === 'play' ? 5 : 0)) // room for the tail of the y
    const d = t.getImageData(0, 0, N, M)
    for (let i = 0; i < d.data.length; i += 4) d.data.set([66, 46, 38, d.data[i + 3] > 105 ? 255 : 0], i)
    t.putImageData(d, 0, 0)
    return lam(grain('#f0cf5a', 8, N, (g) => g.drawImage(c, 0, 0), M))
  }
  const stick = (q, z, words, size) => (quad(...q.map(([x, y], i) => P(x, y, z + (i > 1 ? 0.14 : 0))), told(words, size)).castShadow = false)

  // Shelves
  const wood = (y0, y1) => lam(cut(rect(1010, y0, 1480, y1), 128, 14, { light: 1.5, sat: 1.25, noise: 12, repeat: [4, 1] }))
  const planks = wood(1016, 1074), planks2 = wood(1448, 1484)
  const under = '#4d3322'
  block(494, 1013, 2427, 1076, 3.3, 3.1, planks, planks, planks)
  block(500, 1445, 2012, 1512, 3.3, 3.1, planks2, planks2, planks2)
  for (const [x, a, b] of [[768, 1100, 1445], [768, 1500, 1722], [2168, 1100, 1700]]) block(x - 34, a, x + 34, b, 0.35, 0.3, '#39312d')
  for (const [x, y] of [[712, 1060], [2206, 1050], [712, 1500]]) block(x - 36, y, x + 36, y + 28, 3.42, 0.3, '#6e6a68')

  // Name sign: one line of handwriting in LED tube, clipped to the front of the
  // top shelf, with a cord to the bracket. Letters are [width, strokes], x-height 10.
  const HAND = {
    b: [12.5, 'M0 -3C4 -7 7.5 -15 7 -20C6.5 -24 3 -22 3 -15L3 -5C3 1.5 10.5 1.5 10.5 -5C10.5 -10 5 -10.5 3 -6'],
    e: [10, 'M0 -3C5 -3 8 -6 7 -9C6 -11.5 2 -10.5 2 -5C2 0.5 7 1 10 -3'],
    l: [8.5, 'M0 -3C4 -7 7.5 -15 7 -20C6.5 -24 3 -22 3 -15L3 -5C3 0 6 1 8.5 -3'],
    i: [8, 'M0 -3C1.5 -5 3 -8 3 -10L3 -4C3 0 6 1 8 -3M4 -15.5L4.8 -15.5'],
    n: [15, 'M0 -3C1.5 -6 2 -10 3 -10C4 -10 4 -8 4 -6L4 0M4 -5C5 -11 11 -12 11 -6L11 -3C11 0 13 1 15 -3'],
    d: [15, 'M0 -3L2 -5M10 -7C8 -11.5 2 -11 2 -5C2 1.5 9 1 10 -5M10 -22L10 -4C10 0 13 1 15 -3'],
    a: [15, 'M0 -3L2 -5M10 -7C8 -11.5 2 -11 2 -5C2 1.5 9 1 10 -5M10 -10L10 -4C10 0 13 1 15 -3'],
    g: [15, 'M10 -7C8 -11.5 2 -11 2 -5C2 1.5 9 1 10 -5M10 -10L10 4C10 10 2 10 2 5C2 1 10 1 15 -3'],
    u: [15, 'M0 -3C1 -5 2 -8 2 -10L2 -5C2 1.5 9 1.5 10 -5M10 -10L10 -4C10 0 13 1 15 -3'],
    ' ': [7, ''],
  }
  const SW = 216, SH = 48, sign = [1137, 966]
  const plank = 3.32 // just off the wood
  const signLayer = (paint) => {
    const c = Object.assign(document.createElement('canvas'), { width: SW, height: SH })
    const g = c.getContext('2d')
    paint(g, (hex, wide, dx = 0, dy = 0) => {
      const size = 1.24, name = [...'belinda guan']
      const long = name.reduce((n, l) => n + HAND[l][0], 0) * size
      g.save()
      g.translate((SW - long) / 2 + dx, 32 + dy)
      g.transform(size, 0, -0.14 * size, size, 0, 0)
      g.strokeStyle = hex
      g.lineWidth = wide / size
      g.lineCap = g.lineJoin = 'round'
      for (const l of name) g.stroke(new Path2D(HAND[l][1])), g.translate(HAND[l][0], 0)
      g.restore()
    })
    return finish(c)
  }
  const flatSign = (map, z, more) => {
    const [x, y] = sign, o = add(new THREE.PlaneGeometry(SW * 3 * S(z), SH * 3 * S(z)), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, ...more }), P(x + SW * 1.5, y + SH * 1.5, z))
    o.castShadow = o.receiveShadow = false
    return o.material
  }
  flatSign(signLayer((g, name) => {
    g.shadowColor = '#24102e'
    for (const blur of [7, 4]) (g.shadowBlur = blur), name('#24102e88', 3)
  }), plank)
  const signHalo = flatSign(signLayer((g, name) => {
    g.shadowColor = '#ff6a4a'
    for (const blur of [14, 9, 6, 3]) (g.shadowBlur = blur), name('#ff6a4a', 2.5)
  }), plank + 0.02, { blending: THREE.AdditiveBlending })
  flatSign(signLayer((g, name) => {
    name('#5a2a2c', 2.2, 1, 1), name('#ffc79a', 2.6), name('#fff3dd', 1.3)
    g.fillStyle = '#8a6a4a' // clips
    for (const x of [23, 62, 103, 143, 187]) g.fillRect(x, 31, 2, 3)
  }), plank + 0.04)
  tube([P(1196, 1056, 3.36), P(1120, 1066, 3.36), P(1010, 1060, 3.36), P(890, 1068, 3.36), P(800, 1062, 3.36), P(764, 1080, 3.3), P(768, 1180, 0.5), P(766, 1440, 0.5)], 0.03, '#3a2430', 3).castShadow = false

  // String lights
  const lights = [531, 1503, 570, 1525, 615, 1537, 660, 1540, 700, 1534, 742, 1518, 789, 1494, 820, 1503, 863, 1525, 910, 1537, 959, 1541, 1006, 1534, 1051, 1519, 1098, 1494, 1124, 1505, 1166, 1529, 1208, 1543, 1254, 1546, 1295, 1539, 1334, 1523, 1377, 1495, 1406, 1503, 1454, 1523, 1498, 1535, 1546, 1538, 1594, 1532, 1639, 1517, 1685, 1494, 1713, 1505, 1751, 1529, 1793, 1543, 1831, 1546, 1871, 1540, 1913, 1522, 1956, 1495]
  const wire = [], bulbs = []
  for (let i = 0; i < lights.length; i += 2) wire.push(P(lights[i], lights[i + 1] - 9, 3.5)), bulbs.push(P(lights[i], lights[i + 1] + 3, 3.5))
  add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(wire), 70, 0.022, 3), '#4b4038').castShadow = false
  const bulbMat = glow('#ffe2a0')
  for (const b of bulbs) (add(new THREE.OctahedronGeometry(0.095), bulbMat, b).castShadow = false)

  // ---------- plants ----------
  const cutLeaf = [[0, 0.05], [0.2, -0.08], [0.42, 0.02], [0.52, 0.2], [0.27, 0.29], [0.55, 0.36], [0.52, 0.52], [0.24, 0.48], [0.46, 0.62], [0.37, 0.76], [0.17, 0.64], [0.24, 0.88], [0, 1.05]]
  const heart = [[0, 0.04], [0.22, -0.06], [0.42, 0.1], [0.46, 0.34], [0.34, 0.66], [0, 1.05]]
  const blade = [[0, 0], [0.16, 0.18], [0.2, 0.5], [0.12, 0.8], [0, 1.02]]
  const leafGeo = {}
  const leafShape = (name, pts, wide, bend) => {
    const s = new THREE.Shape()
    pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)))
    // triangulate each half on its own, so the leaf folds along its middle
    const pos = [], uv = [], idx = []
    for (const side of [1, -1]) {
      const c = pts.map(([x, y]) => new THREE.Vector2(x, y))
      const base = pos.length / 3
      for (const { x, y } of c) pos.push(x * side * wide, y, abs(x) * 0.38 - (y - 0.35) ** 2 * bend), uv.push(0.5 + (x * side) / 1.12, max(0, min(1, y)))
      for (const f of THREE.ShapeUtils.triangulateShape(c, [])) idx.push(...f.map((i) => i + base))
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    g.setIndex(idx)
    g.computeVertexNormals()
    leafGeo[name] = g
  }
  leafShape('cut', cutLeaf, 1, 0.45)
  leafShape('heart', heart, 1, 0.45)
  leafShape('blade', blade, 1, 0.6)
  const veins = (light, stripes) => (g, w, h) => {
    if (stripes) {
      g.strokeStyle = stripes
      g.lineWidth = 2
      for (let y = 4; y < h; y += 6) g.beginPath(), g.moveTo(w / 2, y + 3), g.lineTo(3, y - 5), g.moveTo(w / 2, y + 3), g.lineTo(w - 3, y - 5), g.stroke()
    }
    g.fillStyle = light
    g.fillRect(w / 2 - 1, 0, 1, h)
    if (!stripes) for (let y = 5; y < h; y += 7) for (let i = 1; i < w / 2 - 2; i++) for (const d of [-1, 1]) if (i % 3) g.fillRect(w / 2 + d * i, y - i * 0.45, 1, 1)
  }
  const patch = (q, o) => lam(cut(q, 28, 28, { noise: 10, ...o }))
  const G = {
    deep: patch(rect(790, 1840, 940, 1960), { light: 2.1, sat: 1.25, draw: veins('#7fa06a') }),
    mid: patch(rect(630, 1930, 720, 2010), { light: 1.45, sat: 1.35, draw: veins('#a9c08a') }),
    dark: patch(rect(2110, 1480, 2220, 1600), { light: 2.2, sat: 1.4, draw: veins('#6c8f66') }),
    fresh: patch(rect(2000, 620, 2100, 700), { light: 1.6, sat: 1.35, draw: veins('#a6c07a') }),
    pothos: patch(rect(560, 2050, 640, 2110), { light: 1.45, sat: 1.35, draw: veins('#dbe0a8') }),
    red: patch(rect(700, 570, 745, 625), { light: 1.9, sat: 1.2, draw: veins('#a8705c') }),
    olive: patch(rect(820, 665, 900, 690), { light: 1.8, sat: 1.3, draw: veins('#8f8a5c') }),
    stripe: patch(rect(2110, 1480, 2220, 1600), { light: 2.3, sat: 1.3, draw: veins('#b9cf9a', '#a4c08a') }),
  }
  const X = V(), Y = V(), Z = V(), M = new THREE.Matrix4()
  const leaf = (kind, tex, bx, by, tx, ty, z, wide = 1, from) => {
    const a = P(bx, by, z), b = P(tx, ty, z + rnd(-0.2, 0.5))
    const o = add(leafGeo[kind], G[tex], a)
    const len = a.distanceTo(b)
    Y.subVectors(b, a).normalize()
    Z.set(rnd(-0.45, 0.45), rnd(-0.1, 0.4), 1).normalize()
    X.crossVectors(Y, Z).normalize()
    Z.crossVectors(X, Y)
    o.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z))
    o.scale.set(len * wide, len, len * 0.9)
    if (from) tube([P(...from), P((from[0] * 1.2 + bx * 0.8) / 2, (from[1] + by) / 2, (from[2] + z) / 2), a], 0.05, '#7c8f55', 3)
  }

  // Top shelf: potted rubber plant
  lathe(767, 1008, 1.9, [[0, 0], [72, 0], [92, 40], [94, 180], [82, 180], [80, 160], [0, 160]], lam(cut(rect(725, 840, 800, 1000), 24, 32, { light: 1.45, repeat: [3, 1] })), 9)
  for (const [x, y, t] of [[470, 585, 'olive'], [515, 740, 'olive'], [570, 775, 'red'], [605, 590, 'red'], [700, 545, 'red'], [805, 490, 'olive'], [875, 565, 'red'], [972, 605, 'olive'], [930, 670, 'red'], [925, 750, 'olive'], [860, 775, 'red'], [640, 820, 'olive'], [735, 700, 'olive'], [650, 660, 'red'], [830, 640, 'olive']]) {
    const m = 0.5
    leaf('blade', t, 767 + (x - 767) * m * 0.7, 830 + (y - 830) * m, x, y, 2 + rnd(-0.5, 0.8), 1.15, [767, 850, 1.9])
  }
  // Books
  const books = (list, base, z, light = 1.6) =>
    list.forEach(([x0, x1, y]) => block(x0 + 1, y, x1 - 1, base, z, 2, lam(cut(rect(x0 + 3, y + 3, x1 - 3, base - 4), 8, 64, { light, sat: 1.3 })), lam(cut(rect(x0 + 4, y + 120, x1 - 4, base - 40), 10, 10, { light: light * 0.9 })), '#d8c9a8'))
  books([[945, 973, 709], [973, 998, 722], [998, 1027, 694], [1027, 1051, 720], [1051, 1085, 682], [1086, 1111, 710], [1111, 1138, 700]], 1010, 2.5)
  const slant = lam(cut([[1141, 718], [1164, 716], [1206, 1006], [1184, 1008]], 8, 64, { light: 1.6, sat: 1.3 }))
  block(1161, 716, 1185, 1010, 2.5, 2, slant, slant, '#d8c9a8').rotation.z = 0.145
  block(1318, 765, 1486, 1010, 2.1, 0.5, lam(cut(rect(1318, 766, 1485, 1008), 60, 88, { light: 1.5, sat: 1.25 })), '#d9cca6', '#d9cca6', -0.22)

  const ring = (x, y, z, r, d, hex, yaw = 0) => {
    const o = add(new THREE.CylinderGeometry(r * S(z), r * S(z), d, 10), hex, P(x, y, z))
    o.rotation.set(PI / 2, 0, -yaw)
    return o
  }
  // Folding camera
  own('camera-folding', () => {
  const camTex = lam(cut(rect(1612, 800, 1730, 1004), 48, 80, { light: 1.7 }))
  block(1612, 798, 1730, 1008, 1.9, 0.9, camTex, '#2b2624', '#2b2624', 0.25)
  block(1628, 850, 1708, 945, 2.6, 0.8, '#1f1b1a', '#3a3330', '#3a3330', 0.25)
  ring(1672, 893, 2.75, 42, 0.3, '#b9b2a6', 0.25)
  ring(1674, 893, 2.95, 29, 0.25, '#2a2524', 0.25)
  ring(1675, 893, 3.05, 17, 0.2, '#6f8796', 0.25)
  tube([P(1640, 798, 1.6), P(1680, 774, 1.6), P(1728, 780, 1.6), P(1726, 798, 1.6)], 0.05, '#2b2624', 4)
  })
  // Pale vase with a trailing plant
  lathe(1892, 1008, 1.8, [[0, 0], [78, 0], [104, 50], [108, 120], [98, 196], [86, 196], [90, 130], [0, 120]], lam(cut(rect(1835, 920, 1895, 990), 24, 20, { light: 1.45, sat: 1.2, repeat: [3, 1] })), 9)
  for (const [x, y] of [[1830, 820], [1850, 900], [1770, 860], [1745, 915], [1905, 845], [1920, 905], [1948, 870], [1950, 975], [1800, 835], [1990, 830]]) {
    tube([P(1892, 815, 2), P((1892 + x) / 2, min(y, 815) - 18, 2.6), P(x, y - 10, 2.9)], 0.02, '#6d7d4c', 3)
    leaf('heart', 'mid', x, y - 14, x + rnd(-12, 12), y + 26, 3, 1)
  }
  // Instant camera: a wedge body with a flash on top
  own('camera-polaroid', () => {
  const inst = lam(cut(rect(2056, 880, 2214, 1000), 60, 46, { light: 1.35 }))
  block(2058, 878, 2214, 1006, 2.7, 1.9, inst, '#d9d2c3', '#d9d2c3', -0.24)
  block(2060, 820, 2212, 882, 2.1, 1.3, lam(cut(rect(2060, 818, 2210, 874), 60, 22, { light: 1.35 })), '#d9d2c3', '#d9d2c3', -0.24)
  block(2088, 786, 2188, 838, 2.4, 0.7, lam(cut(rect(2088, 788, 2188, 838), 38, 20, { light: 1.5 })), '#2b2624', '#2b2624', -0.24)
  ring(2130, 912, 2.95, 30, 0.35, '#2a2524', -0.24)
  ring(2128, 912, 3.1, 15, 0.25, '#75808c', -0.24)
  })
  block(2250, 984, 2336, 1008, 2.6, 0.9, '#e8e2d6')

  // The leaf that reaches over the frame
  tube([P(2560, 1200, 3.4), P(2420, 960, 3), P(2290, 770, 2.6), P(2160, 610, 2.4)], 0.09, '#6d8a48', 5)
  leaf('cut', 'fresh', 2150, 600, 1985, 800, 2.4, 1.15)
  leaf('cut', 'fresh', 2150, 612, 2222, 508, 2.2, 1.0)

  // Lower shelf
  const card = cut([[525, 1228], [662, 1225], [665, 1446], [525, 1446]], 48, 76, { light: 1.5 })
  quad(P(527, 1228, 2.6), P(660, 1226, 1.9), P(664, 1447, 1.9), P(526, 1447, 2.6), lam(card))
  quad(P(660, 1226, 1.9), P(678, 1236, 0.9), P(680, 1444, 0.9), P(664, 1447, 1.9), col('#e2dccf'))
  own('camera-box', () => {
  block(1484, 1306, 1586, 1448, 2.4, 1.6, lam(cut(rect(1488, 1312, 1584, 1440), 44, 58, { light: 1.6 })), '#3b3431', '#8d8681', 0.24)
  ring(1552, 1352, 2.55, 21, 0.25, '#2a2524', 0.24)
  block(1500, 1290, 1572, 1300, 2, 0.4, '#8d8681', undefined, undefined, 0.24)
  })
  lathe(1645, 1447, 2.1, [[0, 0], [50, 0], [60, 118], [50, 118], [48, 100], [0, 100]], lam(cut(rect(1620, 1335, 1675, 1440), 24, 38, { light: 1.6, repeat: [3, 1] })), 8)
  for (let i = 0; i < 17; i++) {
    const a = i * 2.4, r = i / 17
    leaf('blade', i % 2 ? 'dark' : 'deep', 1645 + cos(a) * 24, 1345, 1645 + cos(a) * (25 + 75 * r), 1200 + r * r * 75 + rnd(0, 16), 2.1 + sin(a) * 0.7, 0.62)
  }
  // Three fat books with the links on their spines
  const linkBook = (name, title, x, top, w, hex, dark) => own(`book-${name}`, () => {
    const tall = (1446 - top) / 3
    const spine = grain(hex, 7, w, (g) => {
      g.fillStyle = dark
      g.fillRect(0, 0, 2, tall), g.fillRect(w - 2, 0, 2, tall)
      g.fillStyle = '#f0cf8a'
      for (const y of [6, 9, tall - 11, tall - 8]) g.fillRect(2, y, w - 4, 1)
      g.fillStyle = '#fff0cf'
      g.font = '15px "Jersey 15"'
      g.textAlign = 'center'
      g.translate(w / 2 - 5, tall / 2)
      g.rotate(PI / 2)
      g.fillText(title, 0, 0)
    }, tall)
    block(x, top, x + w * 3, 1446, 2.5, 2, lam(spine, { emissive: '#ffffff', emissiveMap: spine, emissiveIntensity: 0.12 }), dark, '#e6d8b8')
  })
  linkBook('github', 'GitHub', 1734, 1167, 23, '#4c6140', '#36472e')
  linkBook('linkedin', 'LinkedIn', 1806, 1185, 22, '#a03c33', '#752a25')
  linkBook('email', 'Email', 1875, 1176, 23, '#b98436', '#8c6126')
  const slant2 = lam(cut([[1854, 1186], [1873, 1184], [1893, 1440], [1874, 1442]], 8, 64, { light: 1.6, sat: 1.3 }))
  block(1960, 1184, 1982, 1446, 2.5, 2, slant2, slant2, '#d8c9a8').rotation.z = 0.085

  own('clock', () => {
    const steel = '#8f857d'
    const z = 2.2, s = S(z), x = 828, y = 1332, yaw = 0.14
    const g = new THREE.Group()
    g.position.copy(P(x, y, z))
    g.rotation.y = yaw
    into.add(g)
    const drum = add(new THREE.CylinderGeometry(99 * s, 99 * s, 1, 12), steel, V(0, 0, -0.5), g)
    drum.rotation.x = PI / 2
    const rim = add(new THREE.TorusGeometry(92 * s, 9 * s, 4, 12), '#a89d93', V(0, 0, 0.04), g)
    rim.rotation.z = PI / 12
    const face = new THREE.CircleGeometry(88 * s, 14)
    const dial = add(face, lam(cut(rect(17, 186, 313, 482), 72, 72, { from: 'clock', light: 1.7, sat: 1.1, noise: 6 })), V(0, 0, 0.05), g)
    dial.name = 'dial'
    for (const d of [-1, 1]) {
      const f = add(new THREE.CylinderGeometry(0.1, 0.06, 0.55, 5), steel, V(d * 0.62, -1, -0.2), g)
      f.rotation.z = d * 0.5
      add(new THREE.OctahedronGeometry(0.13), steel, V(d * 0.75, -1.02 - 0.05, -0.2), g)
    }
    add(new THREE.SphereGeometry(0.47, 8, 3, 0, 7, 0, PI / 2), '#a89d93', V(0, 0.99, -0.45), g).scale.y = 0.85
    add(new THREE.CylinderGeometry(0.07, 0.07, 0.25, 5), steel, V(0, 1.45, -0.45), g)
    add(new THREE.TorusGeometry(0.24, 0.045, 4, 9), '#b9aea4', V(0, 1.76, -0.45), g)
  })

  own('radio', () => {
    const z = 2.7, yaw = -0.17
    const f = (x0, y0, x1, y1) => [1005 + x0 * 0.575, 1131 + y0 * 0.6, 1005 + x1 * 0.575, 1131 + y1 * 0.6]
    const front = lam(cut(rect(2, 90, 684, 515), 150, 92, { from: 'radio', light: 1.65, sat: 1.2, noise: 7 }))
    const g = new THREE.Group()
    into.add(g)
    const body = block(...f(0, 90, 690, 516), z, 1.35, front, '#5a4a3e', '#3b332f', 0, g)
    const pivot = body.position.clone()
    for (let i = 0; i < 6; i++) block(...f(52 + i * 42 + (i > 4 ? 20 : 0), 72, 86 + i * 42 + (i > 3 ? 20 : 0), 92), z - 0.2, 0.4, '#e6dcc6', '#b9ae98', undefined, 0, g)
    for (const x of [500, 580]) block(...f(x, 73, x + 28, 92), z - 0.3, 0.3, '#a59c90', undefined, undefined, 0, g)
    for (const x of [28, 652]) block(...f(x, 14, x + 10, 92), z - 0.55, 0.16, '#a59c90', undefined, undefined, 0, g)
    block(...f(28, 0, 662, 26), z - 0.45, 0.35, '#3b332f', undefined, undefined, 0, g)
    const knob = add(new THREE.CylinderGeometry(0.24, 0.24, 0.3, 8), '#b3a898', P(...f(698, 195, 0, 0).slice(0, 2), z - 0.6), g)
    knob.rotation.z = PI / 2
    const sp = add(new THREE.CylinderGeometry(0.78, 0.82, 0.12, 12, 1, true), '#6b4a3c', P(...f(512, 347, 0, 0).slice(0, 2), z + 0.03), g)
    sp.rotation.x = PI / 2
    const lit = add(new THREE.PlaneGeometry(1.75, 0.42), new THREE.MeshBasicMaterial({ visible: false }), P(...f(510, 140, 0, 0).slice(0, 2), z), g)
    lit.name = 'lit'
    lit.castShadow = false
    // turn everything around the middle of the body
    g.children.forEach((c) => c.position.sub(pivot))
    g.position.copy(pivot)
    g.rotation.y = yaw
    stick([[1008, 1304], [1150, 1294], [1160, 1432], [1019, 1442]], 2.78, ['click', 'to', 'play'], 18)
  })

  // Desk, back wall gap and stand
  const deskTex = lam(cut(rect(80, 2618, 860, 2682), 128, 24, { light: 1.55, sat: 1.25, noise: 12, repeat: [3, 1.5] }))
  const deskY = P(0, 2470, 0).y
  const deskZ = 8
  add(new THREE.BoxGeometry(60, 0.7, deskZ), deskTex, V(EYE.x, deskY - 0.35, deskZ / 2))
  const onDesk = (px, py, up = 0) => {
    const f = P(px, py, 0)
    const t = (deskY + up - EYE.y) / (f.y - EYE.y)
    return V(EYE.x + (f.x - EYE.x) * t, deskY + up, D * (1 - t))
  }
  const zAt = (py) => onDesk(0, py).z
  const standTex = lam(cut(rect(1300, 2340, 1850, 2396), 96, 14, { light: 1.7, sat: 1.25, repeat: [2, 2] }))
  block(1006, 2400, 1932, 2434, 5.4, 3.9, lam(cut(rect(1010, 2402, 1900, 2430), 128, 8, { light: 1.35, sat: 1.2 })), standTex, standTex)
  for (const x of [1090, 1840]) for (const [d, z] of [[-30, 4.8], [30, 2.4]]) tube([P(x, 2430, z), onDesk(x + d, z > 3 ? 2590 : 2540)], 0.08, '#26211f', 4)

  own('computer', () => {
    const z = 5, yaw = 0
    const g = new THREE.Group()
    into.add(g)
    const face = (r, w, h, o) => lam(cut(r, w, h, { from: 'computer', light: 1.62, sat: 1.15, noise: 8, ...o }))
    const shell = lam(cut(rect(24, 380, 200, 420), 32, 32, { from: 'computer', light: 1.5, noise: 9 }))
    const back = lam(grain('#b9ab8c', 10, 40, (c, w) => { c.fillStyle = '#4a4234'; for (let y = 8; y < 26; y += 4) c.fillRect(8, y, 24, 2) }))
    const x0 = 1214, x1 = 1660, y0 = 1808, y1 = 2338
    const s = S(z), w = (x1 - x0) * s, h = (y1 - y0) * s, dp = 3.5
    g.position.copy(P((x0 + x1) / 2, (y0 + y1) / 2, z))
    g.position.z -= dp / 2
    g.rotation.y = yaw
    const f = dp / 2, a = w / 2, b = h / 2
    const face4 = (p, m, uv = [[0, 1], [1, 1], [1, 0], [0, 0]]) => {
      const old = into
      into = g
      const o = mesh(p.map((q) => V(...q)), uv, [[0, 3, 2], [0, 2, 1]], m)
      into = old
      return o
    }
    // Glass in photo sprite pixels: 55..420 across, 102..356 down
    const U = (px) => -a + (px / 474) * w, Q = (py) => b - ((py - 30) / 505) * h
    const L = U(58), R = U(418), T = Q(106), B = Q(352)
    const inL = L + 0.1, inR = R - 0.1, inT = T - 0.1, inB = B + 0.08, dz = f - 0.28
    const strip = (r, p) => face4(p, face(r, 48, 20))
    strip(rect(4, 32, 470, 100), [[-a, b, f], [a, b, f], [R, T, f], [L, T, f]])
    strip(rect(4, 100, 54, 350), [[-a, b, f], [L, T, f], [L, B, f], [-a, B, f]])
    strip(rect(422, 100, 470, 350), [[R, T, f], [a, b, f], [a, B, f], [R, B, f]])
    face4([[-a, B, f], [a, B, f], [a, -b, f], [-a, -b, f]], face(rect(4, 356, 470, 532), 110, 42))
    const dark = col('#5c5344')
    face4([[L, T, f], [R, T, f], [inR, inT, dz], [inL, inT, dz]], dark)
    face4([[inL, inB, dz], [inR, inB, dz], [R, B, f], [L, B, f]], col('#a89a7c'))
    face4([[L, T, f], [inL, inT, dz], [inL, inB, dz], [L, B, f]], dark)
    face4([[inR, inT, dz], [R, T, f], [R, B, f], [inR, inB, dz]], dark)
    // Screen: the desktop, painted in later
    const pic = Object.assign(document.createElement('canvas'), { width: 116, height: 80 })
    g.userData.pic = pic
    const glass = face4([[inL, inT, dz], [inR, inT, dz], [inR, inB, dz], [inL, inB, dz]], new THREE.MeshBasicMaterial({ map: finish(pic), side: THREE.DoubleSide }))
    glass.name = 'glass'
    glass.castShadow = glass.receiveShadow = false
    // Shell narrows towards the back, like the real one
    const n = -f, sx = a * 0.86, top = b * 0.9
    face4([[-a, b, f], [a, b, f], [sx, top, n], [-sx, top, n]], shell)
    face4([[a, b, f], [a, -b, f], [sx, -b, n], [sx, top, n]], back)
    face4([[-a, b, f], [-a, -b, f], [-sx, -b, n], [-sx, top, n]], shell)
    face4([[-sx, top, n], [sx, top, n], [sx, -b, n], [-sx, -b, n]], shell)
    add(new THREE.BoxGeometry(w * 0.94, 0.28, dp * 0.92), shell, V(0, -b - 0.14, 0), g)
    // Note and stickers are part of the front texture; the note also lifts off
    const n0 = [U(10), Q(384)], n1 = [U(157), Q(526)]
    face4([[n0[0], n0[1], f + 0.03], [n1[0], n0[1] + 0.03, f + 0.03], [n1[0], n1[1], f + 0.16], [n0[0], n1[1] - 0.03, f + 0.1]], told(['click', 'to', 'start'], 18, 46, 50))
  })

  own('brushes', () => {
    lathe(1096, 2366, 4.9, [[0, 0], [46, 0], [51, 12], [51, 50], [42, 62], [46, 74], [38, 74], [36, 50], [0, 50]], lam(cut(rect(28, 176, 92, 216), 24, 20, { from: 'brushes', light: 1.6, repeat: [2, 1] })), 8)
    const tones = ['#c9a06a', '#3f8a8c', '#8a4a34', '#b98a52', '#2f6b5c', '#a8633e', '#d0b07c']
    for (let i = 0; i < 9; i++) {
      const u = i / 8 - 0.5, a = P(1096 + u * 40, 2310, 4.9 + rnd(-0.25, 0.25)), b = P(1096 + u * 128, 2196 + abs(u) * 60 + rnd(-14, 14), 4.9 + rnd(-0.5, 0.4))
      tube([a, b], 0.05, tones[i % 7], 4)
      const dir = b.clone().sub(a).normalize()
      const at = (d) => b.clone().addScaledVector(dir, d)
      const up = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dir)
      add(new THREE.CylinderGeometry(0.075, 0.06, 0.2, 5), '#b9b3ab', at(0.08)).quaternion.copy(up)
      add(new THREE.CylinderGeometry(0.03, 0.08, 0.3, 5), ['#5a3a26', '#c9a878', '#2e2a2c', '#a5482f'][i % 4], at(0.32)).quaternion.copy(up)
    }
  })

  own('plant', () => {
    const c = (r, w, h) => lam(cut(r, w, h, { from: 'plant', light: 1.6, sat: 1.2 }))
    const pile = [[1706, 2306, 1936, 2366, 5.2, 3, c(rect(12, 284, 232, 334), 64, 16), '#8b979c', 0.08], [1722, 2262, 1930, 2306, 5, 2.7, c(rect(22, 235, 222, 266), 60, 12), '#aeb5b0', -0.12], [1716, 2214, 1896, 2262, 4.8, 2.4, c(rect(10, 196, 190, 220), 56, 10), '#8fb0a4', 0.1]]
    for (const [a, b, d, e, z, dp, m, side, yaw] of pile) block(a, b, d, e, z, dp, m, side, side, yaw)
    lathe(1814, 2216, 4.2, [[0, 0], [46, 0], [50, 74], [42, 74], [40, 62], [0, 62]], col('#d9d6c6'), 8)
    for (let i = 0; i < 34; i++) {
      const a = i * 2.4, r = Math.sqrt(i / 34)
      const x = 1814 + cos(a) * r * 34, y = 2146 - (1 - r) * 34
      leaf('blade', ['deep', 'mid', 'fresh'][i % 3], x, y, 1814 + cos(a) * (24 + r * 78), 2050 + r * 60 + rnd(-14, 14), 4.2 + sin(a) * r * 0.9, 0.95)
    }
  })

  const shades = []
  own('lamp', () => {
    const z = 4.4
    // Green enamel. Each side gets its own tone, painted in, so the round shape
    // reads even with the light coming from inside.
    const sides = grain('#3f7a63', 7, 40, (c, w, h) => {
      for (let i = 0; i < 10; i++) {
        const f = cos(((i + 0.5) / 10) * PI * 2 + 0.95)
        c.fillStyle = f > 0 ? `rgba(196,232,190,${f * 0.6})` : `rgba(12,30,34,${-f * 0.85})`
        c.fillRect(i * 4, 0, 4, h)
      }
    })
    const shade = lam(sides, { emissive: '#ffffff', emissiveMap: sides, emissiveIntensity: 0 })
    const inner = lam(grain('#cfc4ae', 8), { emissive: '#ffb469', emissiveIntensity: 0 })
    const rim = lam(grain('#f0dfae', 8), { emissive: '#ffc777', emissiveIntensity: 0 })
    shades.push(shade, inner, rim)
    lathe(342, 1541, z, [[156, 0], [150, 46], [122, 98], [74, 142], [22, 160], [0, 162]], shade, 10)
    lathe(342, 1543, z, [[150, -3], [161, -3], [161, 7], [150, 7]], rim, 10)
    lathe(342, 1541, z, [[24, 156], [24, 172], [9, 180], [8, 214], [0, 214]], col('#c99a4e', 10), 8)
    lathe(342, 1541, z, [[150, 2], [144, 44], [116, 94], [70, 136], [0, 150]], inner, 10)
    const b = add(new THREE.SphereGeometry(0.5, 8, 6), new THREE.MeshLambertMaterial({ color: '#fff3d6', emissive: '#ffdf9e', emissiveIntensity: 0, flatShading: true }), P(342, 1532, z))
    b.name = 'bulb'
    b.castShadow = false
    stick([[352, 1452], [490, 1465], [477, 1600], [339, 1587]], z + 1.55, ['click', 'me'], 20)
  })

  // Left of the desk: painting, books with a ribbon, plants
  const z0 = 1.4
  quad(P(-60, 2026, z0 - 0.5), P(524, 2042, z0 - 0.5), P(524, 2470, z0 + 0.2), P(-60, 2470, z0 + 0.2), oak)
  quad(P(-60, 2042, z0 - 0.42), P(508, 2058, z0 - 0.42), P(508, 2452, z0 + 0.28), P(-60, 2452, z0 + 0.28), lam(cut([[0, 2044], [385, 2050], [385, 2330], [0, 2350]], 96, 72, { light: 1.6, sat: 1.25 })))
  const row = [[55, 425, 2367, 2412], [48, 440, 2412, 2432], [36, 470, 2432, 2470], [16, 480, 2470, 2510], [-20, 480, 2510, 2552], [-20, 490, 2552, 2606]]
  row.forEach(([a, b, c, d], i) => {
    const clean = a + 235 // the ribbon hides the rest
    block(a, c, b, d, 5.6, 2.6, lam(cut(rect(max(a, 0) + 6, c + 3, clean, d - 3), 76, max(6, round((d - c) / 4)), { light: 1.5 })), '#cfc6b4', ['#b9b3a8', '#d8cbb8', '#e4ddcc', '#4c4744', '#d9d3c6', '#8a625a'][i], [0.03, -0.04, 0.05, -0.02, 0.03, 0][i])
  })
  const silk = col('#e6b8ac', 9)
  quad(P(352, 2362, 5.75), P(402, 2362, 5.75), P(402, 2606, 5.8), P(352, 2606, 5.8), silk)
  for (const d of [-1, 1]) {
    mesh([P(376, 2392, 6.1), P(376 + d * 78, 2362, 6.2), P(376 + d * 84, 2428, 6.3), P(376 + d * 40, 2404, 6.7)], [[0, 0], [1, 1], [1, 0], [0.5, 0.5]], [[0, 1, 3], [1, 2, 3], [0, 3, 2]], silk)
    quad(P(368 + d * 6, 2400, 6.2), P(384 + d * 14, 2400, 6.2), P(384 + d * 88, 2600, 6.5), P(340 + d * 78, 2606, 6.5), silk)
  }
  add(new THREE.OctahedronGeometry(0.17), '#d49c90', P(376, 2396, 6.4))

  lathe(798, 2520, 3.2, [[0, 0], [82, 0], [108, 120], [112, 190], [98, 190], [96, 165], [0, 165]], lam(cut(rect(800, 2350, 890, 2470), 28, 24, { light: 1.7, sat: 1.25, repeat: [3, 1] })), 9)
  const stem = [798, 2340, 3.2]
  for (const l of [['cut', 'deep', 850, 1700, 1010, 1800, 3.2, 1.25], ['heart', 'deep', 850, 1850, 960, 1990, 2.6, 1.3], ['heart', 'mid', 690, 1920, 640, 2050, 3.4, 1.15], ['cut', 'deep', 850, 2010, 740, 2190, 3.9, 1.2], ['heart', 'dark', 900, 2130, 985, 2370, 3.8, 1.05], ['heart', 'dark', 760, 2340, 720, 2490, 4.6, 1.05], ['heart', 'dark', 540, 2210, 430, 2350, 3, 1.05], ['heart', 'deep', 760, 1790, 760, 1860, 2.8, 1.3]])
    leaf(...l, stem)

  lathe(579, 2612, 6.4, [[0, 0], [78, 0], [100, 60], [108, 214], [96, 214], [94, 190], [0, 190]], lam(cut(rect(530, 2420, 620, 2600), 26, 40, { light: 1.35, sat: 1.35, repeat: [3, 1] })), 10)
  for (const [x, y] of [[395, 2065], [385, 2170], [500, 2100], [560, 2020], [610, 2015], [650, 2010], [725, 2025], [700, 2110], [660, 2180], [700, 2230], [640, 2280], [480, 2220], [520, 2170], [590, 2110], [560, 2230], [610, 2190], [440, 2130], [690, 2330]]) {
    const m = rnd(0.5, 0.62)
    leaf('heart', rnd() < 0.7 ? 'pothos' : 'mid', 579 + (x - 579) * m, 2390 + (y - 2390) * (m + 0.12), x, y, 6.4 + rnd(-0.9, 1), 0.95, [579 + (x - 579) * 0.12, 2400, 6.4])
  }

  // Mug with a little cat face, keyboard, photos and prints
  const mz = 7
  const mug = grain('#efe5d6', 9, 64, (g) => {
    g.fillStyle = '#4a3a34'
    for (const x of [10, 21]) g.fillRect(x, 13, 2, 3)
    g.fillRect(15, 17, 3, 1), g.fillRect(16, 18, 1, 1), g.fillRect(14, 19, 2, 1), g.fillRect(17, 19, 2, 1)
    g.fillStyle = '#e7a59c'
    g.fillRect(6, 18, 4, 2), g.fillRect(23, 18, 4, 2)
  }, 28)
  lathe(1040, 2594, mz, [[0, 0], [70, 0], [72, 14], [60, 160], [52, 160], [54, 130], [0, 130]], lam(mug), 9, -PI / 2 + 0.12)
  for (const d of [-1, 1]) {
    const e = add(new THREE.ConeGeometry(0.17, 0.3, 4), '#efe5d6', P(1040 + d * 36, 2424, mz + 0.35))
    e.rotation.z = -d * 0.15
  }
  tube([P(1100, 2470, mz), P(1146, 2478, mz), P(1148, 2530, mz), P(1108, 2560, mz)], 0.08, '#efe5d6', 5)
  add(new THREE.CylinderGeometry(0.72, 0.72, 0.08, 8), '#b98a5a', onDesk(1034, 2606, 0.04))

  const down = (q, up, o = {}) => quad(...q.map(([x, y]) => onDesk(x, y, up)), lam(cut(o.cut ?? q, o.w ?? 40, o.h ?? 32, { light: 1.55, ...o })))
  down([[1040, 2640], [1190, 2560], [1360, 2690], [1087, 2722]], 0.03, { cut: [[1060, 1565], [1255, 1575], [1246, 1865], [1050, 1855]], h: 56 })
  down([[915, 2585], [1062, 2612], [1020, 2668], [862, 2650]], 0.05)
  down([[1818, 2529], [1962, 2552], [1886, 2615], [1736, 2590]], 0.03)
  down([[1690, 2608], [1742, 2600], [1832, 2642], [1750, 2664]], 0.05)

  const kt = lam(cut(rect(1196, 2568, 1660, 2624), 128, 26, { light: 1.35, noise: 5 }))
  const kz = [onDesk(1185, 2572).z, onDesk(1185, 2652).z]
  const kx = [P(1196, 2600, kz[0]).x, P(1690, 2600, kz[0]).x]
  const [k0, k1] = [deskY + 0.62, deskY + 0.28]
  const putty = col('#cfc3a4')
  quad(V(kx[0], k0, kz[0]), V(kx[1], k0, kz[0]), V(kx[1], k1, kz[1]), V(kx[0], k1, kz[1]), kt)
  quad(V(kx[0], k1, kz[1]), V(kx[1], k1, kz[1]), V(kx[1], deskY, kz[1] + 0.06), V(kx[0], deskY, kz[1] + 0.06), putty)
  for (const x of kx) mesh([V(x, k0, kz[0]), V(x, k1, kz[1]), V(x, deskY, kz[1]), V(x, deskY, kz[0])], [[0, 1], [1, 1], [1, 0], [0, 0]], [[0, 1, 2], [0, 2, 3]], putty)
  tube([V(kx[0] + 2.2, deskY + 0.3, kz[0]), V(kx[0] + 2.1, deskY + 0.08, kz[0] - 0.7), V(kx[0] + 2.9, deskY + 0.08, kz[0] - 1.6), P(1500, 2430, 3)], 0.05, '#b9ad90', 4)

  // Right: paper star, pots and the jungle
  const star = []
  for (let i = 0; i < 32; i++) {
    const r = (i % 2 ? 0.96 : 1.32), a = (i / 32) * PI * 2
    star.push(V(cos(a) * r, sin(a) * r, 0))
  }
  const c0 = P(2080, 1846, 0.25)
  mesh([c0.clone().add(V(0, 0, 0.35)), ...star.map((p) => p.add(c0))], [[0.5, 0.5], ...star.map((_, i) => [0.5 + cos((i / 32) * PI * 2) * (i % 2 ? 0.36 : 0.49), 0.5 + sin((i / 32) * PI * 2) * (i % 2 ? 0.36 : 0.49)])], star.map((_, i) => [0, i + 1, ((i + 1) % 32) + 1]), lam(cut(rect(1995, 1760, 2110, 1920), 40, 56, { light: 1.5, noise: 6 })))
  lathe(2140, 2640, 5, [[0, 0], [98, 0], [128, 300], [116, 300], [112, 270], [0, 270]], lam(cut(rect(2030, 2360, 2130, 2560), 28, 40, { light: 2, repeat: [3, 1] })), 9)
  lathe(2395, 2640, 5.8, [[0, 0], [70, 0], [112, 70], [116, 190], [102, 190], [100, 160], [0, 160]], col('#e4dfd2'), 9)
  lathe(2600, 2720, 7.2, [[0, 0], [84, 0], [118, 80], [122, 230], [108, 230], [106, 200], [0, 200]], col('#ddd6c6'), 9)
  const calathea = [2140, 2350, 5]
  for (const [bx, by, x, y] of [[2070, 2090, 2110, 1945], [2060, 2100, 1930, 2020], [2030, 2130, 1870, 2145], [2070, 2200, 1935, 2180], [2100, 2170, 2060, 2060], [2160, 2130, 2170, 1980], [2190, 2160, 2260, 2040], [2170, 2250, 2280, 2200], [2110, 2280, 2010, 2290], [2160, 2210, 2230, 2110]])
    leaf('blade', 'stripe', bx, by, x, y, 5 + rnd(-0.7, 0.9), 1.55, calathea)
  const vine = [2430, 2470, 5.4]
  for (const [bx, by, x, y] of [[2300, 1900, 2190, 1800], [2330, 1950, 2240, 1990], [2360, 1990, 2450, 1900], [2390, 2050, 2290, 2100], [2420, 2110, 2530, 2040], [2440, 2190, 2340, 2230], [2350, 1870, 2400, 1770], [2450, 2240, 2560, 2190]]) leaf('blade', 'deep', bx, by, x, y, 4 + rnd(-0.5, 0.8), 1.35)
  tube([P(...vine), P(2410, 2150, 4.4), P(2330, 1950, 4), P(2270, 1840, 3.8)], 0.07, '#8a6a42', 4)
  const jungle = [2600, 2500, 6.4]
  for (const l of [['cut', 'dark', 2150, 1440, 2210, 1810, 3.6, 1.1], ['cut', 'dark', 2330, 1330, 2090, 1320, 2.8, 0.95], ['cut', 'dark', 2440, 1300, 2480, 1560, 3.8, 1.1], ['cut', 'deep', 2570, 1190, 2650, 1460, 4.2, 1.1], ['heart', 'dark', 2560, 1120, 2640, 1080, 3.4, 1.3], ['heart', 'dark', 2380, 1600, 2420, 1860, 3, 0.95], ['cut', 'dark', 2560, 1580, 2470, 1800, 4.4, 1.15], ['heart', 'deep', 2600, 1700, 2650, 1920, 4.8, 1.1], ['heart', 'dark', 2560, 1880, 2520, 2050, 4, 1.1], ['cut', 'deep', 2560, 2060, 2650, 2260, 5.4, 1.15], ['cut', 'mid', 2470, 2260, 2310, 2360, 5.8, 1.1], ['cut', 'mid', 2520, 2400, 2430, 2610, 7, 1.05], ['heart', 'mid', 2570, 2330, 2650, 2470, 6.6, 1.1], ['cut', 'deep', 2370, 2440, 2160, 2560, 7, 0.75]])
    leaf(...l, rnd() < 0.7 ? jungle : undefined)

  // ---------- characters ----------
  const face = (hex, draw, w = 96, h = 48) => lam(grain(hex, 8, w, draw, h)) // wraps around a ball; the front is at a quarter across
  const ball = (r, m, p, g, sx = 1, sy = 1, sz = 1, n = 8) => {
    const o = add(new THREE.SphereGeometry(r, n, 6), m, V(...p), g)
    o.scale.set(sx, sy, sz)
    return o
  }
  const stand = (px, py, z, size, yaw) => {
    const g = new THREE.Group()
    g.position.copy(P(px, py, z))
    g.scale.setScalar(size)
    g.rotation.y = yaw
    into.add(g)
    return g
  }

  own('cat', () => {
    const z = zAt(2648)
    const g = stand(1998, 2648, z, 1.08, -0.2)
    const cream = '#f1e2cb', ginger = '#d9964f'
    const head = face(cream, (c, w, h) => {
      c.fillStyle = ginger
      c.beginPath(), c.moveTo(24, 20), c.lineTo(10, 0), c.lineTo(38, 0), c.fill()
      c.fillRect(38, 0, 58, 22)
      c.fillStyle = '#4a3630'
      // sleepy, happy eyes
      for (const x of [15, 29]) c.fillRect(x, 25, 5, 1), c.fillRect(x - 1, 24, 1, 1), c.fillRect(x + 5, 24, 1, 1)
      c.fillRect(24, 28, 1, 1), c.fillRect(22, 30, 2, 1), c.fillRect(25, 30, 2, 1), c.fillRect(24, 29, 1, 1)
      c.fillStyle = '#eda79a'
      c.fillRect(11, 28, 4, 2), c.fillRect(34, 28, 4, 2)
    })
    const fur = col(cream), org = col(ginger)
    const body = add(new THREE.CylinderGeometry(0.42, 0.72, 1.15, 8), fur, V(0, 0.57, 0), g)
    body.scale.z = 0.9
    add(new THREE.CylinderGeometry(0.44, 0.74, 0.7, 8, 1, false, PI * 0.6, PI * 0.8), org, V(0, 0.8, -0.02), g)
    ball(0.8, head, [0, 1.62, 0.08], g, 1.12, 0.86, 0.92, 10)
    for (const d of [-1, 1]) {
      const e = add(new THREE.ConeGeometry(0.3, 0.55, 4), d > 0 ? org : fur, V(d * 0.52, 2.28, 0.02), g)
      e.rotation.set(0, PI / 4, -d * 0.28)
      ball(0.2, fur, [d * 0.27, 0.13, 0.62], g, 1, 0.75, 1.3, 6)
      // headphones
      const cup = add(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 8), '#c9574a', V(d * 0.95, 1.62, 0.05), g)
      cup.rotation.z = PI / 2
      const pad = add(new THREE.CylinderGeometry(0.24, 0.24, 0.1, 8), '#8f867e', V(d * 1.1, 1.62, 0.05), g)
      pad.rotation.z = PI / 2
    }
    const band = add(new THREE.TorusGeometry(0.98, 0.075, 4, 9, PI), '#8f867e', V(0, 1.68, 0.05), g)
    band.scale.y = 0.92
    const tail = add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0.5, 0.2, -0.3), V(1.05, 0.14, 0), V(1.1, 0.16, 0.5), V(0.7, 0.18, 0.75)]), 6, 0.13, 5), org, null, g)
    tail.position.set(0, 0, 0)
  })

  own('frog', () => {
    // sits on top of the computer, wearing a mushroom
    const g = stand(1420, 1822, 3.7, 0.56, 0.15)
    const green = '#8fb863'
    const skin = col(green)
    ball(0.95, face(green, (c) => {
      c.fillStyle = '#e9ecc0'
      c.fillRect(8, 33, 32, 15)
      c.fillStyle = '#3f4a2c'
      for (let x = 15; x < 34; x++) c.fillRect(x, 27 + (x < 18 || x > 30 ? -1 : 0), 1, 1)
      c.fillStyle = '#e59c8c'
      c.fillRect(8, 26, 4, 3), c.fillRect(37, 26, 4, 3)
    }), [0, 0.72, 0], g, 1.12, 0.8, 0.95, 10)
    for (const d of [-1, 1]) {
      ball(0.3, skin, [d * 0.52, 1.36, 0.34], g, 1, 1, 0.9, 6)
      ball(0.17, col('#2a2620', 4), [d * 0.53, 1.38, 0.56], g, 1, 1.1, 0.6, 6)
      ball(0.3, skin, [d * 0.72, 0.14, 0.55], g, 1.2, 0.5, 1.2, 6)
      ball(0.2, skin, [d * 0.32, 0.14, 0.85], g, 1, 0.6, 1, 6)
    }
    const capTex = lam(grain('#cf4a3c', 8, 48, (c) => {
      c.fillStyle = '#f6ead6'
      for (const [x, y, r] of [[4, 6, 4], [14, 12, 5], [24, 5, 4], [33, 13, 5], [43, 7, 4], [20, 19, 3], [38, 20, 3], [6, 18, 3]]) c.fillRect(x, y, r, r)
    }))
    add(new THREE.CylinderGeometry(0.36, 0.46, 0.55, 7), '#f1e4cc', V(0, 1.62, -0.05), g)
    const cap = add(new THREE.SphereGeometry(1.05, 9, 4, 0, PI * 2, 0, PI / 2), capTex, V(0, 1.84, -0.05), g)
    cap.scale.y = 0.72
    cap.rotation.z = 0.08
  })

  own('bunny', () => {
    const g = stand(1548, 1010, 2.4, 0.56, 0.2)
    const w = col('#f3ede2')
    ball(0.72, w, [0, 0.6, 0], g, 1, 0.9, 0.9)
    ball(0.74, face('#f3ede2', (c) => {
      c.fillStyle = '#4a3a3c'
      c.fillRect(16, 24, 2, 3), c.fillRect(30, 24, 2, 3), c.fillRect(23, 28, 2, 1), c.fillRect(22, 30, 1, 1), c.fillRect(25, 30, 1, 1), c.fillRect(23, 29, 2, 1)
      c.fillStyle = '#efb0aa'
      c.fillRect(11, 27, 4, 2), c.fillRect(33, 27, 4, 2)
    }), [0, 1.62, 0.05], g, 1.05, 0.9, 0.95, 10)
    for (const d of [-1, 1]) {
      const e = add(new THREE.BoxGeometry(0.3, 1.15, 0.16), w, V(d * 0.3, 2.65, 0), g)
      e.rotation.z = d > 0 ? -0.35 : 0.08
      const i = add(new THREE.BoxGeometry(0.15, 0.85, 0.05), '#efb0aa', V(d * 0.3 + (d > 0 ? 0.02 : 0), 2.63, 0.1), g)
      i.rotation.z = e.rotation.z
      ball(0.2, w, [d * 0.32, 0.12, 0.6], g, 1, 0.7, 1.3, 6)
    }
    const scarf = add(new THREE.CylinderGeometry(0.56, 0.62, 0.24, 8), '#5f8fa8', V(0, 1.06, 0.02), g)
    scarf.rotation.z = 0.04
    add(new THREE.BoxGeometry(0.24, 0.55, 0.08), '#5f8fa8', V(0.32, 0.78, 0.62), g).rotation.z = 0.12
  })


  // ---------- the rest of the room, seen when you roll your chair back ----------
  // Left: a window at dusk
  const [wx0, wy0, wx1, wy1] = [-1000, 330, -330, 1500]
  const sky = (dark) => grain('#000000', 5, 134, (g, w, h) => {
    const tones = dark ? ['#1c1546', '#2c1f63', '#46307f', '#6c4595', '#a05c9c', '#d97f8e', '#f3a67c'] : ['#8fc4e0', '#a3cfe4', '#b9dbe6', '#cfe5e6', '#e4ece0', '#f3ecd6', '#f8e6c4']
    tones.forEach((c, i) => ((g.fillStyle = c), g.fillRect(0, (i * h * 0.8) / 7, w, h)))
    g.fillStyle = dark ? '#fff0c4' : '#fffbe6'
    g.beginPath(), g.arc(94, 52, 15, 0, 7), g.fill()
    if (dark) {
      g.fillStyle = '#2c1f63'
      g.beginPath(), g.arc(87, 47, 13, 0, 7), g.fill()
      g.fillStyle = '#fff4d8'
      for (let i = 0; i < 46; i++) g.fillRect(rnd(0, w) | 0, rnd(0, h * 0.5) | 0, 1, i % 9 ? 1 : 2)
    }
    g.fillStyle = dark ? '#8d528f' : '#ffffff'
    for (const [x, y, l] of [[8, 96, 44], [16, 92, 24], [70, 120, 50], [82, 116, 26]]) g.fillRect(x, y, l, 4)
    g.fillStyle = dark ? '#3c2a6b' : '#9db9b4'
    g.beginPath(), g.moveTo(0, 190), g.quadraticCurveTo(46, 146, 96, 186), g.lineTo(w, 178), g.lineTo(w, h), g.lineTo(0, h), g.fill()
    for (let x = 0; x < w; ) {
      const l = 9 + (rnd(0, 9) | 0), t = 186 + (rnd(0, 26) | 0)
      g.fillStyle = dark ? '#1d1540' : '#7d98a3'
      g.fillRect(x, t, l, h)
      g.fillStyle = dark ? '#ffc46b' : '#d6e2e0'
      for (let y = t + 3; y < h; y += 5) for (let k = 2; k < l - 2; k += 3) if (rnd() < 0.45) g.fillRect(x + k, y, 1, 2)
      x += l + 1
    }
  }, 234)
  const pane = quad(P(wx0, wy0, 0.12), P(wx1, wy0, 0.12), P(wx1, wy1, 0.12), P(wx0, wy1, 0.12), new THREE.MeshBasicMaterial({ map: sky(true) }))
  const skies = { true: pane.material.map, false: sky(false) }
  const sash = lam(grain('#d9cbb8', 9))
  const mx = (wx0 + wx1) / 2, my = 860
  for (const q of [[wx0 - 44, wy0 - 44, wx1 + 44, wy0], [wx0 - 44, wy0, wx0, wy1], [wx1, wy0, wx1 + 44, wy1], [mx - 13, wy0, mx + 13, wy1], [wx0, my - 13, wx1, my + 13]]) block(...q, 0.6, 0.6, sash)
  block(wx0 - 80, wy1, wx1 + 80, wy1 + 50, 2, 2, sash)
  tube([P(-1200, 262, 1.5), P(-660, 262, 1.5), P(-120, 262, 1.5)], 0.1, '#6b4630', 5)
  // Curtains hang in folds
  const cloth = lam(grain('#a8566a', 10))
  for (const [a, b, tie] of [[-1190, -930, -1160], [-400, -140, -170]]) {
    const pts = [], uv = [], f = [], n = 10
    for (let r = 0; r < 5; r++) for (let i = 0; i <= n; i++) {
      const y = [262, 700, 1130, 1330, 1720][r], pull = [0, 0.12, 0.66, 0.6, 0.3][r]
      const x = a + ((b - a) * i) / n
      pts.push(P(x + (tie - x) * pull, y, 1.35 + (i % 2 ? 0.32 : -0.22) * (1 - pull * 0.5))), uv.push([i / n, 1 - r / 4])
    }
    for (let r = 0; r < 4; r++) for (let i = 0; i < n; i++) {
      const o = r * (n + 1) + i
      f.push([o, o + n + 1, o + 1], [o + 1, o + n + 1, o + n + 2])
    }
    mesh(pts, uv, f, cloth)
  }
  // On the sill: a cactus and a small pot
  lathe(-840, 1498, 1.4, [[0, 0], [44, 0], [58, 84], [50, 84], [0, 74]], col('#c27a52'), 8)
  lathe(-840, 1420, 1.4, [[0, 0], [34, 10], [44, 60], [36, 128], [0, 146]], lam(grain('#5f8a56', 10, 24, (g) => { g.fillStyle = '#86ad70'; for (let i = 0; i < 24; i += 4) g.fillRect(i, 0, 1, 24) })), 8)
  add(new THREE.OctahedronGeometry(0.16), '#ef9aa8', P(-840, 1268, 1.4))
  lathe(-520, 1498, 1.4, [[0, 0], [40, 0], [50, 70], [42, 70], [0, 60]], col('#e7ddca'), 8)
  for (let i = 0; i < 9; i++) leaf('blade', i % 2 ? 'fresh' : 'mid', -520 + cos(i * 2.4) * 14, 1430, -520 + cos(i * 2.4) * (30 + i * 9), 1300 + i * 8, 1.4 + sin(i) * 0.4, 0.8)

  // A fish tank on the desk, glowing softly
  const tz = 5.2
  const water = new THREE.MeshBasicMaterial({ map: grain('#000000', 6, 120, (g, w, h) => {
    ;['#8f8be8', '#7a78dc', '#6668cc', '#5659b8', '#484aa2', '#3c3c8a'].forEach((c, i) => ((g.fillStyle = c), g.fillRect(0, (i * h) / 6, w, h)))
    g.fillStyle = '#c9a27c', g.fillRect(0, h - 9, w, 9)
    g.fillStyle = '#e8c79c'
    for (let i = 0; i < 40; i++) g.fillRect(rnd(0, w) | 0, h - 1 - (rnd(0, 8) | 0), 2, 1)
    for (const [x, t, c] of [[12, 26, '#4f9a78'], [18, 38, '#3b7d68'], [100, 20, '#4f9a78'], [107, 34, '#3b7d68'], [94, 44, '#6db387']]) for (let y = t; y < h - 7; y++) (g.fillStyle = c), g.fillRect(x + round(sin(y / 4) * 2), y, 3, 1)
    const fish = (x, y, c, d) => {
      g.fillStyle = c
      g.fillRect(x, y, 11, 5), g.fillRect(x + 2, y - 1, 7, 7), g.fillRect(d > 0 ? x - 4 : x + 11, y - 1, 4, 3), g.fillRect(d > 0 ? x - 4 : x + 11, y + 3, 4, 3)
      g.fillStyle = '#1f1838', g.fillRect(d > 0 ? x + 8 : x + 2, y + 1, 1, 2)
    }
    fish(36, 22, '#ff9a4a', 1), fish(68, 38, '#ffd27a', -1), fish(48, 50, '#ff7f7f', 1)
    g.fillStyle = '#d9d8ff'
    for (const [x, y] of [[54, 18], [57, 12], [55, 7], [64, 32], [62, 26]]) g.fillRect(x, y, 2, 2)
  }, 76) })
  block(-930, 2210, -470, 2560, tz, 2.4, water, water, col('#5b5470'))
  for (const [a, b, c, d] of [[-944, 2190, -456, 2222], [-944, 2550, -456, 2590]]) block(a, b, c, d, tz + 0.12, 2.64, '#4a3a4e')
  // More books, a candle and a pencil cup
  for (const [i, c] of ['#7d5a78', '#c9a05c', '#58707e'].entries()) block(-390 + i * 9, 2480 + i * 40, -130 - i * 7, 2518 + i * 40, 5.8, 2.2, c, '#e0d5bf', c, [0.06, -0.05, 0.02][i])
  lathe(-262, 2478, 5, [[0, 0], [52, 0], [52, 72], [44, 72], [0, 60]], col('#e9dcc4'), 8)
  const flameMat = glow('#ffd9a0')
  const flame = add(new THREE.OctahedronGeometry(0.15), flameMat, P(-262, 2384, 5))
  flame.scale.y = 1.7
  flame.castShadow = false

  // Right: small pictures of my own, and cube shelves
  const picture = (x0, y0, x1, y1, hex, draw, frame = '#4a2f22') => {
    block(x0, y0, x1, y1, 0.35, 0.35, frame)
    const w = 60, h = round((60 * (y1 - y0)) / (x1 - x0))
    quad(P(x0 + 16, y0 + 16, 0.4), P(x1 - 16, y0 + 16, 0.4), P(x1 - 16, y1 - 16, 0.4), P(x0 + 16, y1 - 16, 0.4), lam(grain(hex, 7, w, draw, h)))
  }
  picture(2790, 190, 3150, 690, '#2f2a5c', (g, w, h) => {
    g.fillStyle = '#f4dfa6', g.beginPath(), g.arc(w / 2, h * 0.36, 15, 0, 7), g.fill()
    g.fillStyle = '#e0c385', g.fillRect(22, 24, 4, 3), g.fillRect(33, 31, 5, 4), g.fillRect(28, 38, 3, 2)
    g.fillStyle = '#c8648a', g.beginPath(), g.moveTo(0, h), g.lineTo(18, h * 0.66), g.lineTo(32, h * 0.8), g.lineTo(44, h * 0.6), g.lineTo(w, h * 0.78), g.lineTo(w, h), g.fill()
    g.fillStyle = '#ffeec6'
    for (let i = 0; i < 16; i++) g.fillRect(rnd(2, w) | 0, rnd(2, h * 0.6) | 0, 1, 1)
  })
  picture(3250, 330, 3560, 640, '#f0dcb4', (g, w) => {
    g.fillStyle = '#c96a4a', g.fillRect(17, 24, 26, 20), g.fillRect(14, 28, 32, 14)
    g.fillStyle = '#6a8f56', g.fillRect(28, 12, 3, 12), g.fillRect(31, 13, 8, 4), g.fillRect(20, 16, 8, 4)
    g.fillStyle = '#e79a72', g.fillRect(19, 27, 5, 4)
  }, '#c79a5c')
  picture(3650, 170, 3880, 560, '#5d7f74', (g, w, h) => {
    g.fillStyle = '#f2e6cf', g.fillRect(18, h * 0.4, 24, 30), g.fillRect(20, h * 0.4 - 8, 6, 9), g.fillRect(34, h * 0.4 - 8, 6, 9), g.fillRect(14, h * 0.4 + 18, 32, 26)
    g.fillStyle = '#3a2c34', g.fillRect(24, h * 0.4 + 9, 3, 4), g.fillRect(34, h * 0.4 + 9, 3, 4), g.fillRect(29, h * 0.4 + 15, 3, 2)
  })
  const [cx0, cy0, cx1, cy1] = [2920, 1000, 3720, 1880]
  block(cx0, cy0, cx1, cy1, 0.3, 0.2, '#5a3a28')
  const cz = 3.4, cd = 3.2
  for (const y of [cy0, (cy0 + cy1) / 2, cy1]) block(cx0 - 14, y - 20, cx1 + 14, y + 20, cz, cd, planks, planks, planks)
  for (const x of [cx0, (cx0 + cx1) / 2, cx1]) block(x - 18, cy0, x + 18, cy1, cz - 0.02, cd, planks, planks, planks)
  const spines = (x, base, list) => list.forEach(([w, h, c], i) => {
    block(x, base - h, x + w - 3, base, cz - 0.5, 2, lam(grain(c, 9, 10, (g, W2, H2) => { g.fillStyle = '#ecd9a8'; g.fillRect(1, 7, 8, 1), g.fillRect(1, 10, 8, 1), g.fillRect(2, H2 - 9, 6, 2) }, 48)), c, '#e0d5bf')
    x += w
  })
  spines(2950, 1418, [[40, 300, '#7a4058'], [34, 270, '#c98a4c'], [46, 310, '#3f5a6c'], [32, 250, '#d9c9a4'], [40, 290, '#5f7a58'], [36, 262, '#8a5078']])
  spines(3352, 1858, [[42, 280, '#4a5488'], [36, 310, '#b5614a'], [40, 262, '#d8b46a'], [34, 296, '#6a4a70'], [44, 280, '#58806f']])
  // A globe, a trailing plant and a little ghost live in the other cubes
  lathe(3520, 1418, 2.4, [[0, 0], [60, 0], [54, 14], [10, 24], [10, 60], [0, 60]], col('#b98a4a'), 8)
  add(new THREE.IcosahedronGeometry(1, 1), lam(grain('#6f97b8', 8, 40, (g) => { g.fillStyle = '#8fae72'; for (const q of [[4, 8, 9, 12], [8, 18, 5, 10], [20, 6, 14, 9], [24, 16, 7, 9], [33, 24, 5, 4]]) g.fillRect(...q) })), P(3520, 1262, 2.4)).rotation.y = 0.6
  lathe(3130, 1858, 2.4, [[0, 0], [56, 0], [74, 100], [64, 100], [0, 90]], col('#d98a68'), 9)
  for (let i = 0; i < 12; i++) {
    const a = i * 2.4
    leaf('heart', i % 2 ? 'fresh' : 'deep', 3130 + cos(a) * 30, 1740, 3130 + cos(a) * 130, 1690 + sin(a) * 90 - (i % 3) * 40, 3 + sin(a) * 0.5, 1.1, [3130, 1760, 2.4])
  }
  for (const [x, y] of [[3030, 1860], [3010, 1950], [3046, 2030]]) leaf('heart', 'mid', x, y - 40, x - 14, y + 50, 3.7, 1.05)
  lathe(3030, 988, 2.2, [[0, 0], [66, 0], [84, 110], [72, 110], [0, 96]], col('#e2d6c2'), 9)
  for (let i = 0; i < 14; i++) leaf('blade', i % 3 ? 'olive' : 'red', 3030 + cos(i * 2.4) * 20, 880, 3030 + cos(i * 2.4) * (60 + i * 9), 660 + i * 12, 2.3 + sin(i * 2.4) * 0.8, 0.9)
  spines(3290, 978, [[44, 190, '#c98a4c'], [38, 220, '#54496e'], [46, 176, '#a85a5a']])
  add(new THREE.SphereGeometry(0.62, 8, 6), '#f0cb5c', P(3580, 928, 2.4)).scale.y = 0.95
  add(new THREE.ConeGeometry(0.13, 0.3, 4), '#e8843c', P(3580, 884, 2.95)).rotation.x = PI / 2
  add(new THREE.SphereGeometry(0.4, 8, 5), '#f4d572', P(3580, 868, 2.45))
  for (const x of [3564, 3598]) add(new THREE.BoxGeometry(0.1, 0.12, 0.08), '#3a2c34', P(x, 872, 2.86))

  // A mushroom lamp, the second warm light in the room
  lathe(3110, 2610, 5.6, [[0, 0], [70, 0], [60, 20], [34, 60], [30, 180], [0, 180]], col('#efe0c4'), 9)
  const capMat = lam(grain('#e8743c', 7, 48, (g) => { g.fillStyle = '#ffe9c2'; for (const [x, y, r] of [[4, 8, 5], [14, 15, 4], [24, 7, 5], [34, 14, 5], [43, 8, 4]]) g.fillRect(x, y, r, r) }, 24), { emissive: '#ff8a3c', emissiveIntensity: 0 })
  lathe(3110, 2436, 5.6, [[0, -4], [140, 0], [146, 22], [118, 84], [62, 124], [0, 136]], capMat, 11).castShadow = false
  // Big floor plant in the corner, and one more pot
  lathe(3560, 2660, 6, [[0, 0], [90, 0], [124, 230], [110, 230], [0, 205]], col('#7c5a78'), 9)
  for (const l of [['cut', 'deep', 3500, 2160, 3380, 2010, 5.6, 1.15], ['cut', 'dark', 3600, 2100, 3700, 1950, 5.2, 1.15], ['cut', 'deep', 3660, 2230, 3850, 2190, 6, 1.1], ['cut', 'mid', 3480, 2290, 3310, 2300, 6.4, 1.05], ['heart', 'deep', 3560, 2250, 3540, 2080, 6.6, 1.2], ['cut', 'dark', 3640, 2340, 3790, 2430, 6.8, 1], ['heart', 'dark', 3480, 2370, 3370, 2470, 7, 1]]) leaf(...l, [3560, 2450, 6])
  for (const l of [['cut', 'dark', 2700, 1700, 2820, 1850, 4.6, 1.1], ['heart', 'deep', 2690, 1980, 2790, 2110, 5, 1.1], ['cut', 'deep', 2700, 2200, 2850, 2330, 5.6, 1.05], ['cut', 'dark', 2680, 1380, 2810, 1500, 4, 1.05]]) leaf(...l, [2600, 2500, 6.4])
  block(2830, 2560, 3000, 2584, 6.6, 1.6, '#6a7f8c', '#e0d5bf', '#6a7f8c', 0.1)

  // ---------- light ----------
  const hemi = new THREE.HemisphereLight()
  const sun = new THREE.DirectionalLight()
  sun.position.set(2, 34, 26)
  sun.target.position.set(15, 8, 0)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 22, bottom: -22, near: 1, far: 90 })
  sun.shadow.bias = -0.002
  sun.shadow.normalBias = 0.05
  const lamp = new THREE.PointLight('#ffa04c', 0, 0, 1.75)
  lamp.castShadow = true
  lamp.shadow.mapSize.set(512, 512)
  lamp.shadow.bias = -0.01
  lamp.shadow.normalBias = 0.06
  scene.add(hemi, sun, sun.target, lamp)
  // Light that has bounced around, so the lamp's pool fades out gently
  const spot = (hex, p, decay) => {
    const l = new THREE.PointLight(hex, 0, 0, decay)
    l.position.copy(p)
    scene.add(l)
    return l
  }
  const halo = spot('#ff9340', P(420, 1720, 8), 1.7)
  const moon = spot('#7f63ff', P(-640, 900, 7), 1.2)
  const far = spot('#6446e0', P(2500, 500, 16), 1)
  const tank = spot('#7a6cff', P(-700, 2350, 8), 1.7)
  const front = spot('#ffc48c', P(1420, 2050, 15), 1.9) // keeps the computer and the cat creamy
  const shroom = spot('#ff9246', P(3110, 2500, 7.6), 1.55)
  const neon = spot('#ff9a6c', P(1461, 1040, 5), 1.9)
  const candle = spot('#ff9440', P(-262, 2360, 6.4), 1.8)
  // Soft warm light from the viewer's side, so the front of things isn't dark
  const fill = new THREE.DirectionalLight()
  fill.position.set(6, 16, 45)
  fill.target.position.set(14, 9, 0)
  scene.add(fill, fill.target)
  const small = [620, 960, 1300, 1640, 1950].map((x) => {
    const l = new THREE.PointLight('#ffa450', 0, 0, 1.8)
    l.position.copy(P(x, 1540, 4.6))
    scene.add(l)
    return l
  })
  const screen = new THREE.PointLight('#ffa878', 0, 0, 1.8)
  screen.position.copy(P(1410, 2060, 7.5))
  scene.add(screen)

  // The desktop goes on the little screen: hill, a column of files, a taskbar
  const art = await load('/desktop/meadow.png')
  const g = parts.computer.children[0].userData.pic.getContext('2d')
  const r = 80 / art.height
  g.drawImage(art, (116 - art.width * r) * 0.7, 0, art.width * r, 80)
  const files = ['about_me', 'experience', 'projects', 'sketchbook', 'resume', 'github', 'linkedin', 'email']
  for (const [i, name] of files.entries()) g.drawImage(await load(`/desktop/${name}.png`), i < 5 ? 5 : 99, 4 + (i < 5 ? i : i - 5) * 13, 12, 12)
  const bar = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h) }
  bar(0, 71, 116, 9, '#cdc8c0'), bar(0, 71, 116, 1, '#ffffff')
  bar(2, 73, 22, 6, '#1b1722'), bar(2, 73, 21, 5, '#ffffff'), bar(3, 74, 20, 4, '#dcd7cf')
  bar(5, 74, 5, 2, '#dc3f35'), bar(6, 76, 3, 2, '#fff0d2'), bar(12, 75, 9, 2, '#1b1722')
  bar(96, 73, 18, 6, '#a9a39b')

  // ---------- drawing ----------
  const ghost = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })
  const all = []
  scene.traverse((o) => {
    if (!o.isMesh) return
    let p = o
    while (p.parent !== scene) p = p.parent
    o.userData.part = Object.keys(parts).find((n) => parts[n] === p) ?? 'room'
    o.userData.mat = o.material
    all.push(o)
  })
  const bulb = parts.lamp.getObjectByName('bulb')
  // In tall windows some things stand elsewhere (photo pixels: right, down)
  const MOVED = { clock: [114, 0], radio: [59, 0], lamp: [1128, -1188] }
  const DEPTH = { clock: 2.2, radio: 2.7, lamp: 4.4 }

  function setup({ night, tall, show }) {
    for (const o of all) o.material = o.userData.part === show ? o.userData.mat : ghost
    for (const [n, [x, y]] of Object.entries(MOVED)) parts[n].position.set(tall ? x * S(DEPTH[n]) : 0, tall ? -y * S(DEPTH[n]) : 0, 0)
    const [lx, ly] = tall ? MOVED.lamp : [0, 0]
    lamp.position.copy(P(342 + lx, 1590 + ly, 4.4))
    hemi.color.set(night ? '#4a3cb8' : '#f4f1ff')
    hemi.groundColor.set(night ? '#3c1c52' : '#c9b09a')
    hemi.intensity = night ? 0.4 : 2.15
    sun.color.set(night ? '#6a52e0' : '#fff1da')
    sun.intensity = night ? 0.22 : 1.75
    lamp.intensity = night ? 104 : 0
    small.forEach((l) => (l.intensity = night ? 6.5 : 0))
    halo.position.copy(P(420 + lx, 1720 + ly, 8))
    halo.intensity = night ? 42 : 0
    moon.intensity = night ? 6.5 : 0
    far.intensity = night ? 3 : 0
    tank.intensity = night ? 9 : 0
    shroom.intensity = night ? 24 : 0
    front.intensity = night ? 62 : 0
    candle.intensity = night ? 9 : 0
    neon.intensity = night ? 3 : 0
    signHalo.opacity = night ? 0.8 : 0.35
    capMat.emissiveIntensity = night ? 0.75 : 0
    pane.material.map = skies[!!night]
    water.color.set(night ? '#c8c0ff' : '#ffffff')
    if (!night) water.color.setRGB(1.15, 1.75, 1.15)
    screen.intensity = night ? 7 : 0
    bulb.material.emissiveIntensity = night ? 1.2 : 0.1
    shades.forEach((m, i) => (m.emissiveIntensity = night ? [0.5, 0.9, 0.75][i] : 0))
    fill.color.set(night ? '#ff9a50' : '#ffc48e')
    fill.intensity = night ? 0.16 : 0.35
    bulbMat.color.set(night ? '#ffe2a0' : '#f1e6cc')
  }

  const eye = new THREE.PerspectiveCamera()
  eye.position.set(EYE.x, EYE.y, D)
  function frame([x0, y0, x1, y1]) {
    const n = 1, f = n / D
    eye.updateMatrixWorld()
    eye.projectionMatrix.makePerspective((x0 / 100 - EYE.x) * f, (x1 / 100 - EYE.x) * f, ((H - y0) / 100 - EYE.y) * f, ((H - y1) / 100 - EYE.y) * f, n, 200)
    eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert()
    return eye
  }
  // Where a named mesh lands in the photo: [x0, y0, x1, y1]
  function box(part, name) {
    frame([0, 0, W, H])
    setup({ show: 'room' })
    scene.updateMatrixWorld(true)
    const o = parts[part].getObjectByName(name), v = V(), b = [1e9, 1e9, -1e9, -1e9]
    const p = o.geometry.attributes.position
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).project(eye)
      const x = (v.x * 0.5 + 0.5) * W, y = (0.5 - v.y * 0.5) * H
      b[0] = min(b[0], x), b[1] = min(b[1], y), b[2] = max(b[2], x), b[3] = max(b[3], y)
    }
    return b
  }
  return { scene, parts, setup, frame, box, MOVED }
}

// Old consoles had 32 shades per colour and hid the steps with a dot pattern
const post = `
uniform sampler2D t; uniform float night; varying vec2 vUv;
float bayer(vec2 p){ vec2 q = mod(floor(p), 4.); int i = int(q.x + q.y*4.);
  int m[16] = int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5); return (float(m[i]) + .5) / 16.; }
void main(){
  vec4 c = texture2D(t, vUv);
  vec3 x = c.rgb;
  x = x / (1. + max(max(x.r, max(x.g, x.b)) - .8, 0.) * .75);   // soft shoulder, so lamps don't burn out
  x = mix(x*12.92, 1.055*pow(max(x, 0.), vec3(1./2.4)) - .055, step(.0031308, x));
  float l = dot(x, vec3(.3,.59,.11));
  x = mix(vec3(l), x, 1.08);
  // Evening: shadows lean purple, light leans orange, and there is more between them
  vec3 e = mix(x, x * x * (3. - 2. * x), .35);
  e += vec3(.03, .0, .085) * (1. - smoothstep(0., .45, l));
  e *= mix(vec3(1.), vec3(1.04, .99, .92), smoothstep(.35, .8, l));
  x = mix(x, e, night);
  x = floor(clamp(x, 0., 1.) * 31. + bayer(gl_FragCoord.xy)) / 31.;
  gl_FragColor = vec4(x, step(.5, c.a));
}`

export class Ps1Painter {
  constructor() {
    const r = (this.r = new THREE.WebGLRenderer({ alpha: true, premultipliedAlpha: false, preserveDrawingBuffer: true }))
    r.outputColorSpace = THREE.LinearSRGBColorSpace
    r.shadowMap.enabled = true
    r.shadowMap.type = THREE.PCFSoftShadowMap
    r.setClearColor(0, 0)
    this.t = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { t: { value: this.t.texture }, night: { value: 0 } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: post }))
    this.flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  }
  draw(room, area, w, h, options) {
    room.setup(options)
    this.quad.material.uniforms.night.value = options.night ? 1 : 0
    this.r.setSize(w, h, false)
    this.t.setSize(w, h)
    this.r.setRenderTarget(this.t)
    this.r.clear()
    this.r.render(room.scene, room.frame(area))
    this.r.setRenderTarget(null)
    this.r.render(this.quad, this.flat)
    return this.r.domElement
  }
}
