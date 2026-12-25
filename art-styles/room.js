// The room as a simple 3D model. Each art style builds it with its own colours,
// smoothness and lights, then post.js draws it in that style.
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const { PI, sin, cos } = Math
const V = (x, y, z) => new THREE.Vector3(x, y, z)

function picture(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

const fill = (g, c, ...r) => ((g.fillStyle = c), g.fillRect(...r))
const dot = (g, c, x, y, rx, ry = rx, a = 0) => {
  g.fillStyle = c
  g.beginPath()
  g.ellipse(x, y, rx, ry, a, 0, 7)
  g.fill()
}
const shape = (g, c, d) => ((g.fillStyle = c), g.fill(new Path2D(d)))
const stroke = (g, c, w, d) => {
  g.strokeStyle = c
  g.lineWidth = w
  g.lineCap = 'round'
  g.stroke(new Path2D(d))
}

const ART = {
  tulip: (g, w, h) => {
    fill(g, '#f3e7cf', 0, 0, w, h)
    stroke(g, '#5f7d52', 7, 'M100 270C96 210 108 170 102 120')
    shape(g, '#6f8f5e', 'M100 262C50 230 44 180 52 140 84 170 100 210 100 262zM102 250C140 226 152 190 150 156 120 180 104 210 102 250z')
    shape(g, '#c9506a', 'M70 60C62 110 78 134 102 134 128 134 142 108 134 58L116 82 102 44 88 82z')
    shape(g, '#e58a96', 'M88 82L102 44 116 82C118 110 110 130 102 134 92 128 86 108 88 82z')
  },
  mountain: (g, w, h) => {
    fill(g, '#efc79a', 0, 0, w, h)
    dot(g, '#d9573f', 214, 62, 28)
    shape(g, '#5d7f97', 'M0 170L60 128 104 74 128 52 152 74 206 130 300 172V200H0z')
    shape(g, '#fbf1de', 'M104 74L128 52 152 74 166 89 146 84 132 98 116 84 92 92z')
    shape(g, '#2f5468', 'M0 160C60 140 110 176 170 160S270 150 300 164V200H0z')
  },
  moon: (g, w, h) => {
    fill(g, '#2c4766', 0, 0, w, h)
    dot(g, '#f6e2a6', 122, 78, 38)
    dot(g, '#2c4766', 106, 70, 32)
    shape(g, '#5e88a2', 'M0 200C40 170 70 220 110 196S180 180 200 200V290H0z')
    shape(g, '#a9c6cb', 'M0 236C50 210 80 250 120 232S180 220 200 236V290H0z')
  },
  flowers: (g, w, h) => {
    fill(g, '#e79a4f', 0, 0, w, h)
    fill(g, '#c96f4a', 0, 220, w, 70)
    for (const [x, y, c, r] of [[70, 70, '#d9423c', 22], [118, 54, '#fbf1de', 18], [142, 96, '#7d4f86', 20], [94, 104, '#f5cf62', 20], [52, 112, '#fbf1de', 15], [128, 134, '#d9423c', 16], [80, 140, '#7d4f86', 14]]) {
      stroke(g, '#4c6b45', 4, `M${x} ${y}L100 190`)
      for (let i = 0; i < 6; i++) dot(g, c, x + cos(i) * r * 0.55, y + sin(i) * r * 0.55, r * 0.55)
      dot(g, '#3d3350', x, y, r * 0.3)
    }
    shape(g, '#4d7181', 'M80 180H120L114 204C134 226 128 258 114 262H86C72 258 66 226 86 204z')
  },
  cat: (g, w, h) => {
    fill(g, '#e9b94c', 0, 0, w, h)
    shape(g, '#2d2740', 'M60 270C40 200 64 150 78 132L70 84 96 104H112L138 84 132 132C156 170 160 220 150 270z')
    dot(g, '#e9b94c', 92, 122, 6)
    dot(g, '#e9b94c', 118, 122, 6)
    stroke(g, '#2d2740', 13, 'M148 262C186 250 178 208 166 196')
    fill(g, '#c64a3c', 0, 20, w, 34)
  },
  leaf: (g, w, h) => {
    fill(g, '#f6eddc', 0, 0, w, h)
    stroke(g, '#55734e', 5, 'M100 270C104 190 96 110 100 40')
    for (let i = 0; i < 6; i++) {
      dot(g, '#7b9a68', 70, 80 + i * 32, 32, 11, 0.5)
      dot(g, '#64855a', 132, 74 + i * 32, 32, 11, -0.5)
    }
  },
  photo1: (g, w, h) => photo(g, w, h, '#8fb3c4', '#4d6d5a', '#f3dfb4'),
  photo2: (g, w, h) => photo(g, w, h, '#e7a598', '#7d5470', '#fbe3b8'),
  photo3: (g, w, h) => photo(g, w, h, '#5a5f92', '#2f2f55', '#f1c57c'),
  music: (g, w, h) => {
    fill(g, '#f3e7cf', 0, 0, w, h)
    for (let s = 0; s < 4; s++) for (let l = 0; l < 4; l++) fill(g, '#8b7a6a', 16, 26 + s * 42 + l * 6, w - 32, 1.6)
    for (let i = 0; i < 26; i++) dot(g, '#3a2f3f', 28 + ((i * 53) % (w - 56)), 26 + (i % 4) * 42 + ((i * 7) % 18), 4.5, 3.4)
  },
  note1: (g, w, h) => note(g, w, h, '#f4cf62', ['water', 'the', 'plants!']),
  note2: (g, w, h) => note(g, w, h, '#f4cf62', ['come', 'on in!']),
  note3: (g, w, h) => note(g, w, h, '#eda3a0', ['hi :)']),
  clock: (g, w) => {
    const r = w / 2
    dot(g, '#f7ebce', r, r, r)
    g.fillStyle = '#33293a'
    g.font = `bold ${w * 0.13}px Georgia`
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    ;['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((n, i) => {
      g.save()
      g.translate(r, r)
      g.rotate((i * PI) / 6)
      g.fillText(n, 0, -r * 0.76)
      g.restore()
    })
  },
  screen: (g, w, h) => {
    fill(g, '#ffe3a3', 0, 0, w, h)
    dot(g, '#fff3cf', 292, 130, 38)
    shape(g, '#8b86b5', 'M0 210C60 140 120 150 180 200S320 150 400 200V300H0z')
    shape(g, '#4b4a7c', 'M0 250C90 200 160 260 240 236S360 220 400 244V300H0z')
    for (let i = 0; i < 5; i++) {
      const x = 28 + i * 73
      shape(g, '#2a2440', `M${x - 4} 30h26l8 8h26v44h-60z`)
      shape(g, '#fffaf1', `M${x} 34h20l8 8h24v36h-52z`)
    }
  },
  sky: (g, w, h, [a, b, c, night]) => {
    const s = g.createLinearGradient(0, 0, 0, h)
    s.addColorStop(0, a)
    s.addColorStop(1, b)
    g.fillStyle = s
    g.fillRect(0, 0, w, h)
    if (night) for (let i = 0; i < 40; i++) dot(g, '#fff4d8', (i * 97) % w, (i * 61) % (h * 0.6), 1 + (i % 3) * 0.6)
    else for (const [x, y] of [[70, 90], [230, 150]]) {
      dot(g, '#ffffff', x, y, 40, 16)
      dot(g, '#ffffff', x + 14, y - 13, 22, 17)
    }
    for (let i = 0; i < 9; i++) {
      const y = h - 190 - ((i * 47) % 100)
      fill(g, c, i * 36, y, 38, h)
      for (let k = 0; k < 27; k++)
        if ((k * 7 + i * 5) % 3) fill(g, night ? '#f7c568' : '#fff6e0', i * 36 + 7 + (k % 3) * 9, y + 12 + ((k / 3) | 0) * 18, 5, 9)
    }
  },
}
function photo(g, w, h, sky, land, sun) {
  fill(g, '#fbf5e8', 0, 0, w, h)
  const s = g.createLinearGradient(0, 10, 0, h - 40)
  s.addColorStop(0, sky)
  s.addColorStop(1, sun)
  g.fillStyle = s
  g.fillRect(12, 12, w - 24, h - 56)
  shape(g, land, `M12 ${h - 44}V${h - 90}C60 ${h - 130} 100 ${h - 70} ${w - 12} ${h - 104}V${h - 44}z`)
}
function note(g, w, h, c, lines) {
  fill(g, c, 0, 0, w, h)
  g.fillStyle = '#3a2f3f'
  g.font = `${w * 0.24}px "Segoe Print", "Comic Sans MS", cursive`
  g.textAlign = 'center'
  lines.forEach((l, i) => g.fillText(l, w / 2, h * (0.58 + (i - (lines.length - 1) / 2) * 0.27)))
}

export function buildRoom(style) {
  const { colors: C, smooth, toon, diorama, window: hasWindow } = style
  const scene = new THREE.Scene()
  scene.background = new THREE.Color(C.back ?? C.wall)
  const seg = smooth ? 32 : 9

  let steps
  if (toon) {
    steps = new THREE.DataTexture(new Uint8Array(toon), toon.length, 1, THREE.RedFormat)
    steps.minFilter = steps.magFilter = THREE.NearestFilter
    steps.needsUpdate = true
  }
  const cache = {}
  const mat = (color, more = {}) => {
    const key = color + JSON.stringify(more.map ? { m: more.map.uuid } : more)
    const hex = C[color] ?? color
    return (cache[key] ??= toon
      ? new THREE.MeshToonMaterial({ color: hex, gradientMap: steps, side: THREE.DoubleSide, ...more })
      : new THREE.MeshStandardMaterial({ color: hex, roughness: 0.85, flatShading: !smooth, side: THREE.DoubleSide, ...more }))
  }
  const art = (name, w = 200, h = 290, extra) => mat('#ffffff', { map: picture(w, h, (g) => ART[name](g, w, h, extra)) })
  const glow = (color, power = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(C[color] ?? color).multiplyScalar(power) })

  const add = (geo, m, x = 0, y = 0, z = 0, into = scene) => {
    const o = new THREE.Mesh(geo, typeof m === 'string' ? mat(m) : m)
    o.position.set(x, y, z)
    o.castShadow = o.receiveShadow = !(o.material instanceof THREE.MeshBasicMaterial)
    into.add(o)
    return o
  }
  const group = (x, y, z, turn = 0, into = scene) => {
    const g = new THREE.Group()
    g.position.set(x, y, z)
    g.rotation.y = turn
    into.add(g)
    return g
  }
  // y is the bottom of the box
  const box = (w, h, d, m, x, y, z, into, r = 0) =>
    add(r && smooth ? new RoundedBoxGeometry(w, h, d, 4, r) : r ? new RoundedBoxGeometry(w, h, d, 1, r) : new THREE.BoxGeometry(w, h, d), m, x, y + h / 2, z, into)
  const lathe = (pts, m, x, y, z, into, n = seg) =>
    add(new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), n), m, x, y, z, into)
  const cyl = (r1, r2, h, m, x, y, z, into, n = seg) => add(new THREE.CylinderGeometry(r1, r2, h, n), m, x, y + h / 2, z, into)
  const tube = (pts, r, m, into) =>
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), smooth ? 24 : 7, r, smooth ? 8 : 5), m, 0, 0, 0, into)
  const paper = (m, w, h, x, y, z, tilt = 0, into) => {
    const p = box(w, h, 0.05, m, x, y - h / 2, z, into)
    p.rotation.z = tilt
    return p
  }

  // Walls, desk and floor
  const half = diorama ? 11.5 : 26
  const wallTop = diorama ? 11.6 : 20
  const floorY = -7.5
  box(half * 2, wallTop - floorY, 0.5, 'wall', 0, floorY, -0.27)
  if (diorama) {
    box(0.5, wallTop - floorY, 15, 'wall2', -half - 0.25, floorY, 6.98)
    for (let i = 0; i < 10; i++) box(half * 2 + 0.5, 0.45, 1.46, i % 2 ? 'floor' : 'floor2', -0.25, floorY - 0.45, 0.25 + i * 1.5)
    box(half * 2, 0.8, 0.2, 'trim', 0, floorY, 0.1)
    box(0.2, 0.8, 14.4, 'trim', -half + 0.1, floorY, 7.2)
    const rug = cyl(4.6, 4.6, 0.12, 'rug', 1, floorY, 10, scene, smooth ? 48 : 14)
    rug.scale.z = 0.7
    const rug2 = cyl(3.4, 3.4, 0.14, 'rug2', 1, floorY, 10, scene, smooth ? 48 : 14)
    rug2.scale.z = 0.7
    // stool
    cyl(1.7, 1.6, 0.55, 'coral', 1, floorY + 3.9, 9.4)
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const leg = cyl(0.17, 0.13, 4, 'wood2', 1 + x * 1.15, floorY, 9.4 + z * 1.15)
      leg.rotation.set(-z * 0.08, 0, x * 0.08)
    }
    // on the floor
    box(2.6, 0.5, 1.9, 'blue', -7.6, floorY, 11, scene).rotation.y = 0.3
    box(2.3, 0.45, 1.7, 'cream', -7.5, floorY + 0.5, 11, scene).rotation.y = -0.1
    box(2.1, 0.5, 1.6, 'coral', -7.6, floorY + 0.95, 11, scene).rotation.y = 0.5
  }
  const deskHalf = diorama ? 9.2 : 26
  box(deskHalf * 2, 0.55, 6.8, 'wood', 0, -0.55, 3.5)
  if (diorama) {
    for (const x of [-8.4, 8.4]) for (const z of [0.9, 6.2]) box(0.6, 7, 0.6, 'wood2', x, floorY, z)
    box(4.4, 4.6, 5.6, 'wood2', 6, -5.2, 3.4)
    for (let i = 0; i < 3; i++) {
      box(3.9, 1.25, 0.15, 'wood', 6, -4.95 + i * 1.45, 6.24)
      add(new THREE.SphereGeometry(0.16, seg, seg), 'metal', 6, -4.3 + i * 1.45, 6.4)
    }
  } else for (const z of [2.2, 4.4]) box(52, 0.02, 0.05, 'wood2', 0, -0.01, z)

  // Shelf
  const shelfY = 7.3
  box(13.4, 0.5, 2.3, 'wood', 0.3, shelfY - 0.5, 1.15)
  for (const x of [-4.8, 5.4]) {
    box(0.35, 1.5, 0.2, 'metal', x, shelfY - 2, 0.12)
    box(0.35, 0.18, 1.7, 'metal', x, shelfY - 0.68, 0.9)
  }

  // String lights
  const wire = []
  const bulbs = []
  for (let i = 0; i <= 30; i++) {
    const t = i / 30
    const y = shelfY - 0.55 - Math.abs(sin(t * PI * 4)) * 0.55
    wire.push(V(-6.4 + t * 13.4, y, 2.4))
    if (i % 2) bulbs.push([-6.4 + t * 13.4, y - 0.16])
  }
  add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(wire), 90, 0.03, 4), 'dark')
  for (const [x, y] of bulbs) add(new THREE.SphereGeometry(0.13, smooth ? 12 : 5, smooth ? 10 : 4), glow('bulb', style.bulbs ?? 1), x, y, 2.4)

  // Alarm clock
  const clock = group(-4.3, shelfY, 1.15, 0.12)
  const face = 1.05
  const ring = add(new THREE.CylinderGeometry(face + 0.14, face + 0.14, 0.7, smooth ? 40 : 12), 'metal', 0, 1.45, 0, clock)
  ring.rotation.x = PI / 2
  add(new THREE.CircleGeometry(face, 40), art('clock', 400, 400), 0, 1.45, 0.37, clock)
  for (const s of [-1, 1]) {
    const bell = add(new THREE.SphereGeometry(0.42, seg, seg, 0, 7, 0, PI / 2), 'metal', s * 0.62, 2.5, 0, clock)
    bell.rotation.z = -s * 0.5
    const foot = cyl(0.09, 0.07, 0.55, 'metal', s * 0.7, 0, 0.05, clock)
    foot.rotation.z = s * 0.45
  }
  const loop = add(new THREE.TorusGeometry(0.32, 0.05, 6, smooth ? 24 : 9), 'metal', 0, 3.05, 0, clock)
  loop.scale.y = 0.8
  const hand = (len, w, z, m) => {
    const p = group(0, 1.45, z, 0, clock)
    add(new THREE.BoxGeometry(w, len, 0.02), m, 0, len / 2 - 0.08, 0, p).castShadow = false
    return p
  }
  const hands = [hand(0.6, 0.1, 0.41, 'dark'), hand(0.88, 0.07, 0.43, 'dark'), hand(0.9, 0.035, 0.45, 'coral')]

  // Radio
  const radio = group(-0.6, shelfY, 1.1)
  box(4.1, 2.4, 1.1, 'cream', 0, 0, 0, radio, 0.12)
  box(4.12, 0.72, 1.14, 'dark', 0, 1.62, 0, radio, 0.08)
  box(1.7, 0.34, 0.06, 'amber', 0.95, 1.82, 0.58, radio)
  for (let i = 0; i < 4; i++) box(0.3, 0.16, 0.3, 'cream', -1.7 + i * 0.4, 2.36, 0.1, radio)
  const speaker = (r, m, z) => (add(new THREE.CylinderGeometry(r, r, 0.08, smooth ? 40 : 12), m, 1.05, 0.83, z, radio).rotation.x = PI / 2)
  speaker(0.74, 'dark', 0.57)
  speaker(0.52, 'metal', 0.6)
  speaker(0.4, 'dark', 0.63)
  speaker(0.14, 'metal', 0.67)
  box(1.7, 1.05, 0.06, 'metal', -0.95, 0.32, 0.56, radio, 0.05)
  box(1.15, 0.62, 0.06, 'dark', -0.95, 0.54, 0.6, radio)
  for (const s of [-1, 1]) add(new THREE.CylinderGeometry(0.13, 0.13, 0.05, seg), 'cream', -0.95 + s * 0.3, 0.85, 0.65, radio).rotation.x = PI / 2
  for (const s of [-1, 1]) box(0.12, 0.5, 0.12, 'metal', s * 1.8, 2.4, 0, radio)
  box(3.72, 0.13, 0.13, 'metal', 0, 2.8, 0, radio)
  const aerial = cyl(0.035, 0.035, 2.2, 'metal', 1.95, 2.6, -0.2, radio, 6)
  aerial.rotation.z = -0.5

  // Camera
  const cam = group(2.35, shelfY, 1.2, -0.15)
  box(1.35, 1, 0.65, 'dark', 0, 0, 0, cam, 0.08)
  box(1.36, 0.28, 0.66, 'metal', 0, 0.86, 0, cam, 0.06)
  box(0.45, 0.25, 0.5, 'metal', 0, 1.12, 0, cam)
  for (const [r, m, z] of [[0.4, 'metal', 0.42], [0.31, 'dark', 0.52], [0.16, 'blue', 0.62]]) add(new THREE.CylinderGeometry(r, r, 0.25, seg), m, 0, 0.46, z, cam).rotation.x = PI / 2

  // Shelf books, and a spiky plant
  const spines = [['blue', 2.3, 0.4], ['cream', 2, 0.32], ['coral', 2.45, 0.45], ['leaf2', 2.15, 0.36], ['mustard', 2.3, 0.38]]
  let bx = 5
  spines.forEach(([c, h, w], i) => {
    const b = group(bx + w / 2, shelfY, 1.15)
    box(w, h, 1.5, c, 0, 0, 0, b, 0.04)
    box(w + 0.01, 0.1, 1.51, 'cream', 0, h * 0.78, 0, b)
    if (i === 4) (b.rotation.z = -0.13), (b.position.x -= 0.02)
    bx += w + 0.03
  })
  const succ = group(4.05, shelfY, 1.2)
  lathe([[0, 0], [0.42, 0], [0.52, 0.85], [0.44, 0.85], [0.4, 0.75], [0, 0.75]], 'pot2', 0, 0, 0, succ)
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4
    const s = add(new THREE.ConeGeometry(0.13, 1.35 - (i % 3) * 0.2, smooth ? 8 : 4), i % 2 ? 'leaf' : 'leaf2', cos(a) * 0.2, 1.3, sin(a) * 0.2, succ)
    s.userData.part = 'spikes'
    s.rotation.set(sin(a) * 0.5 * (i / 13), 0, -cos(a) * 0.55 * (0.3 + i / 13))
  }

  // Pin board
  box(8.6, 5.1, 0.16, 'wood2', 0.3, 1.2, 0.08)
  box(8.2, 4.7, 0.2, 'cork', 0.3, 1.4, 0.1)
  const pins = [
    ['tulip', 1.5, 2.2, -3, 4.9, 0.03], ['photo1', 1.35, 1.6, -1.35, 5.2, -0.06], ['music', 2.1, 1.6, 0.6, 5.35, 0.02],
    ['photo2', 1.35, 1.6, 2.35, 5.1, 0.05], ['photo3', 1.45, 1.75, 3.65, 4.6, -0.05], ['note1', 0.95, 0.95, 3, 3.6, 0.1],
    ['note3', 0.85, 0.85, -3.35, 3.2, -0.08], ['leaf', 1.2, 1.7, -2.45, 2.6, 0.06], ['photo1', 1.2, 1.4, 3.6, 2.4, 0.05],
  ]
  pins.forEach(([n, w, h, x, y, t], i) => {
    paper(art(n, 200, (200 * h) / w), w, h, x, y, 0.26 + i * 0.012, t)
    add(new THREE.SphereGeometry(0.09, seg, 6), ['coral', 'blue', 'mustard'][i % 3], x, y + h / 2 - 0.14, 0.36 + i * 0.012)
  })

  // Prints on the wall
  const prints = hasWindow
    ? [['tulip', 2.1, 3, 8.9, 8.2, -0.02], ['cat', 2.5, 3.6, 8.6, 4.2, 0.02], ['photo2', 1.3, 1.6, 10.9, 6.2, 0.07]]
    : [['cat', 2.9, 4.2, -8.7, 4.6, 0.02], ['moon', 1.9, 2.7, -10.7, 8.4, -0.03], ['photo3', 1.3, 1.6, -6.3, 5.4, -0.06], ['photo2', 1.3, 1.6, -6.2, 3.3, 0.07],
       ['flowers', 2.5, 3.6, 9, 8, 0], ['leaf', 1.8, 2.5, 9, 4, 0.03], ['photo1', 1.3, 1.6, 6.4, 5, -0.05]]
  if (diorama) prints.splice(1, 1)
  prints.forEach(([n, w, h, x, y, t]) => {
    if (n === 'flowers') box(w + 0.4, h + 0.4, 0.14, 'wood2', x, y - h / 2 - 0.2, 0.07)
    paper(art(n, 200, (200 * h) / w), w, h, x, y, 0.17, t)
    if (n !== 'flowers') for (const s of [-1, 1]) paper(s > 0 ? 'mustard' : 'coral', 0.6, 0.24, x + (s * w) / 2 - h * 0.5 * t, y + h / 2 + (s * w * t) / 2, 0.22, -s * 0.7)
  })

  // Window: on the back wall, or on the side wall of the cut-away room
  if (hasWindow) {
    const win = diorama ? group(-half + 0.05, 1.6, 7.2, PI / 2) : group(-9.2, 0.9, 0.05)
    const [w, h] = diorama ? [6.4, 7] : [6, 8]
    add(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: picture(320, 420, (g) => ART.sky(g, 320, 420, style.sky)) }), 0, h / 2, 0.03, win)
    for (const s of [-1, 0, 1]) box(s ? 0.4 : 0.22, h + 0.4, 0.35, 'trim', (s * w) / 2, -0.2, 0.15, win)
    for (const y of [-0.3, h * 0.5, h - 0.1]) box(w + 0.4, y === h * 0.5 ? 0.2 : 0.4, 0.35, 'trim', 0, y, 0.15, win)
    box(w + 1.2, 0.25, 0.9, 'trim', 0, -0.5, 0.4, win)
    for (const s of [-1, 1]) {
      const cloth = new THREE.PlaneGeometry(1.7, h + 1.6, 24, 1)
      const p = cloth.attributes.position
      for (let i = 0; i < p.count; i++) p.setZ(i, sin(p.getX(i) * 9) * 0.16)
      cloth.computeVertexNormals()
      add(cloth, 'curtain', s * (w / 2 + 0.35), h / 2 - 0.1, 0.65, win)
    }
    const rod = add(new THREE.CylinderGeometry(0.08, 0.08, w + 3, 8), 'metal', 0, h + 0.75, 0.65, win)
    rod.rotation.z = PI / 2
  }

  // Computer on its stand
  box(8.4, 0.35, 4, 'wood3', 0.3, 0.7, 2.3)
  for (const x of [-3, 3.6]) box(0.3, 0.7, 3.4, 'metal', x, 0, 2.3)
  const mac = group(0.3, 1.05, 2.3)
  box(3.5, 4.2, 3.1, 'mac', 0, 0.12, 0, mac, 0.16)
  box(3.1, 0.2, 2.8, 'mac2', 0, 0, 0, mac)
  box(2.9, 2.25, 0.1, 'mac2', 0, 1.75, 1.54, mac, 0.05)
  box(2.66, 2.0, 0.1, 'dark', 0, 1.875, 1.57, mac, 0.05)
  add(new THREE.PlaneGeometry(2.42, 1.78), new THREE.MeshBasicMaterial({ map: picture(400, 300, (g) => ART.screen(g, 400, 300)), color: new THREE.Color(1, 1, 1).multiplyScalar(style.screen ?? 1) }), 0, 2.875, 1.64, mac)
  box(1.15, 0.1, 0.06, 'dark', 0.85, 0.98, 1.55, mac)
  box(0.4, 0.12, 0.05, 'mac2', 0.85, 0.84, 1.56, mac)
  paper(art('note2', 200, 200), 0.8, 0.8, -1.05, 0.95, 1.6, -0.06, mac)
  ;['coral', 'mustard'].forEach((c, i) => (add(new THREE.CylinderGeometry(0.13, 0.13, 0.05, seg), c, -0.3 + i * 0.32, 0.7, 1.57, mac).rotation.x = PI / 2))

  // Brushes in a jar
  const jar = group(-2.95, 1.05, 2.9)
  lathe([[0, 0], [0.46, 0], [0.5, 0.95], [0.42, 0.95], [0.4, 0.2], [0, 0.2]], 'pot1', 0, 0, 0, jar)
  ;['coral', 'blue', 'mustard', 'wood', 'leaf', 'dark'].forEach((c, i) => {
    const b = group(cos(i * 1.1) * 0.2, 0.3, sin(i * 1.1) * 0.2, 0, jar)
    b.rotation.set(sin(i * 1.1) * 0.2, 0, -cos(i * 1.1) * 0.28)
    cyl(0.055, 0.045, 1.2 + (i % 3) * 0.2, c, 0, 0, 0, b, 6).userData.part = 'brush' + (i % 2)
    add(new THREE.ConeGeometry(0.09, 0.36, 6), 'wood2', 0, 1.36 + (i % 3) * 0.2, 0, b).userData.part = 'brush' + (i % 2)
  })

  // Books with a little plant on top
  const pile = group(3.35, 1.05, 2.6)
  ;[['blue', 1.9], ['cream', 1.75], ['leaf2', 1.8], ['coral', 1.5]].forEach(([c, w], i) => (box(w, 0.32, 1.35, c, 0, i * 0.33, 0, pile, 0.04).rotation.y = [0.05, -0.08, 0.04, 0.16][i]))
  lathe([[0, 0], [0.34, 0], [0.42, 0.62], [0, 0.6]], 'pot3', 0, 1.33, 0, pile)
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4
    const r = Math.sqrt(i / 26) * 0.62
    add(new THREE.IcosahedronGeometry(0.2, smooth ? 2 : 0), i % 3 ? 'leaf' : 'leaf3', cos(a) * r, 2.38 - r * 0.45 + (i % 4) * 0.05, sin(a) * r, pile).userData.part = 'sprout'
  }

  // Keyboard, mouse, mug, loose papers
  const kb = group(0.1, 0, 5.5)
  box(4.7, 0.24, 1.5, 'mac', 0, 0, 0, kb, 0.07)
  for (let r = 0; r < 4; r++) {
    const n = r === 3 ? 7 : 14
    for (let i = 0; i < n; i++) {
      const w = r === 3 ? (i === 3 ? 1.8 : 0.36) : 0.27
      const x = r === 3 ? (i < 3 ? -2 + i * 0.42 : i === 3 ? 0.05 : 0.8 + (i - 3) * 0.42 - 0.02) : -2.05 + i * 0.315
      box(w, 0.13, 0.26, 'mac2', x, 0.21, -0.5 + r * 0.33, kb).userData.part = 'keys'
    }
  }
  const mouse = group(3.4, 0, 5.5, -0.15)
  box(0.7, 0.32, 1.05, 'mac', 0, 0, 0, mouse, 0.12)
  box(0.62, 0.05, 0.36, 'mac2', 0, 0.3, -0.28, mouse)
  tube([V(3.35, 0.1, 4.95), V(3.2, 0.06, 4.6), V(2.5, 0.06, 4.6), V(2, 0.06, 4.4)], 0.04, 'mac2')
  const mug = group(-3.6, 0, 5.3)
  lathe([[0, 0], [0.5, 0], [0.55, 0.1], [0.55, 1.05], [0.47, 1.05], [0.47, 0.85], [0, 0.85]], 'mug', 0, 0, 0, mug)
  cyl(0.46, 0.46, 0.02, 'coffee', 0, 0.87, 0, mug)
  add(new THREE.TorusGeometry(0.3, 0.09, 8, smooth ? 24 : 9), 'mug', -0.6, 0.55, 0, mug)
  const flat = (n, w, h, x, z, turn) => {
    const p = paper(art(n, 200, (200 * h) / w), w, h, 0, 0, 0)
    p.position.set(x, 0.03, z)
    p.rotation.set(-PI / 2, 0, turn)
  }
  flat('leaf', 1.5, 2, -5.3, 5.2, 0.35)
  flat('photo2', 1.1, 1.3, 5.3, 5.5, -0.4)
  flat('photo1', 1.1, 1.3, 6.3, 5.1, 0.25)

  // Big leaves
  const cut = [[0, 0.06], [0.18, -0.07], [0.4, 0], [0.53, 0.2], [0.3, 0.27], [0.57, 0.33], [0.56, 0.48], [0.27, 0.46], [0.51, 0.57], [0.44, 0.7], [0.2, 0.63], [0.34, 0.79], [0.22, 0.92], [0.1, 0.8], [0, 1.1]]
  const plain = [[0, 0], [0.13, 0.12], [0.2, 0.32], [0.2, 0.55], [0.13, 0.8], [0, 1.1]]
  const leafGeo = (pts, size) => {
    const s = new THREE.Shape()
    pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)))
    pts.slice(1, -1).reverse().forEach(([x, y]) => s.lineTo(-x, y))
    const g = new THREE.ShapeGeometry(s)
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const [x, y] = [p.getX(i), p.getY(i)]
      p.setZ(i, Math.abs(x) * 0.22 - (y - 0.3) ** 2 * 0.35)
    }
    g.scale(size, size, size)
    g.computeVertexNormals()
    return g
  }
  const plant = (at, pot, potR, potH, list, pts, tones) => {
    const p = group(...at)
    lathe([[0, 0], [potR * 0.72, 0], [potR, potH * 0.96], [potR, potH], [potR * 0.86, potH], [potR * 0.84, potH * 0.88], [0, potH * 0.88]], pot, 0, 0, 0, p)
    list.forEach(([x, y, z, size, dx, dy], i) => {
      const end = V(x, y, z)
      tube([V(x * 0.08, potH * 0.85, z * 0.08), V(x * 0.4, potH + (y - potH) * 0.6, z * 0.4), end], 0.06, 'stem', p)
      const l = add(leafGeo(pts, size), tones[i % tones.length], x, y, z, p)
      const up = V(dx, dy, 0.35).normalize()
      const out = V(dx * 0.25, 0.35, 1).normalize()
      const side = V(0, 0, 0).crossVectors(up, out).normalize()
      l.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, up, side.clone().cross(up)))
    })
  }
  const greens = ['leaf', 'leaf2', 'leaf3']
  const big = [[-1.5, 5.2, 0.6, 2.3, -0.7, 0.1], [1.3, 6, 0.3, 2.5, 0.5, 0.3], [-0.4, 6.8, 0, 2.3, -0.3, 0.8], [1.9, 4, 0.9, 2.2, 0.9, -0.4], [-2, 3.5, 1, 2, -0.9, -0.5], [0.3, 4.4, 1.4, 2.2, 0.2, -0.7]]
  const lush = Array.from({ length: 15 }, (_, i) => {
    const a = i * 2.4
    const r = 0.5 + (i / 15) * 1
    return [cos(a) * r, 3.4 - (i / 15) * 1.2, sin(a) * r * 0.6 + 0.3, 1.9, cos(a) * 0.8, 0.9 - i * 0.09]
  })
  if (diorama) {
    plant([9.6, floorY, 9.6, -0.4], 'pot1', 1.4, 2.5, big.map(([x, y, z, s, a, b]) => [x * 1.1, y * 1.1 + 1.4, z, s * 1.15, a, b]), cut, greens)
    plant([-6.9, 0, 2.7, 0.3], 'pot2', 0.95, 1.5, lush, plain, greens)
  } else {
    plant([-6.6, 0, 3.4], 'pot2', 1.15, 1.8, lush.map((l) => [l[0] * 1.2, l[1] * 1.1, l[2], 2.1, l[4], l[5]]), plain, greens)
    if (!hasWindow) plant([-9.6, 0, 2.4], 'pot1', 1.2, 1.7, big.map(([x, y, z, s, a, b]) => [x, y * 0.8, z, s, a, b]), cut, greens)
    plant([8.4, 0, 3.2], 'pot3', 1.35, 1.9, big.map(([x, y, z, s, a, b]) => [x * 1.05, y * 1.02, z, s * 1.12, a, b]), cut, greens)
  }

  // Hanging lamp
  const lampAt = diorama ? [-5.7, 7.6, 4.4] : [-6.1, 8.1, 3.2]
  const lamp = group(...lampAt)
  const dome = []
  for (let i = 0; i <= 8; i++) dome.push([sin((i / 8) * PI * 0.5) * 1.75 + 0.02, cos((i / 8) * PI * 0.5) * 1.25])
  lathe(dome, 'lamp', 0, 0, 0, lamp, smooth ? 40 : 10)
  cyl(0.04, 0.04, 14, 'dark', 0, 1.2, 0, lamp, 5).visible = !diorama
  if (diorama) cyl(0.04, 0.04, 2.8, 'dark', 0, 1.2, 0, lamp, 5)
  add(new THREE.SphereGeometry(0.5, seg, seg), glow('bulb', style.lamp ? 2 : 1), 0, 0.05, 0, lamp)

  // Lights
  const L = style.lights
  scene.add(new THREE.HemisphereLight(L.sky[0], L.sky[1], L.sky[2]))
  const sun = new THREE.DirectionalLight(L.sun[0], L.sun[1])
  sun.position.set(...L.sun[2])
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, far: 80 })
  sun.shadow.bias = -0.0008
  sun.shadow.normalBias = 0.04
  sun.shadow.radius = L.soft ?? 5
  scene.add(sun)
  if (style.lamp) {
    const p = new THREE.PointLight(C.warm, style.lamp, 0, 1.6)
    p.position.set(lampAt[0], lampAt[1] - 0.9, lampAt[2])
    p.castShadow = true
    p.shadow.mapSize.set(1024, 1024)
    p.shadow.bias = -0.004
    p.shadow.normalBias = 0.05
    p.shadow.radius = 6
    scene.add(p)
    for (const x of [-4, 0.3, 4.6]) {
      const s = new THREE.PointLight(C.warm, style.lamp * 0.13, 0, 1.8)
      s.position.set(x, shelfY - 0.9, 3)
      scene.add(s)
    }
    const screenLight = new THREE.PointLight('#ffe3a3', style.lamp * 0.1, 0, 1.8)
    screenLight.position.set(0.3, 3.8, 5)
    scene.add(screenLight)
  }

  // Flat colour per object, so the outlines know where one thing ends.
  // Tiny parts share a colour, or the ink would swallow them.
  const parts = {}
  const ids = new Map()
  let n = 0
  scene.traverse((o) => {
    if (!o.isMesh) return
    const part = o.userData.part
    if (part && parts[part]) return ids.set(o, parts[part])
    n++
    ids.set(o, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, color: new THREE.Color().setRGB(((n * 37) % 251) / 251, ((n * 101) % 241) / 241, ((n * 173) % 239) / 239) }))
    if (part) parts[part] = ids.get(o)
  })

  const setTime = (now) => {
    const s = now.getSeconds()
    const m = now.getMinutes() + s / 60
    const h = (now.getHours() % 12) + m / 60
    ;[h / 12, m / 60, s / 60].forEach((t, i) => (hands[i].rotation.z = -t * PI * 2))
  }
  return { scene, ids, setTime }
}
