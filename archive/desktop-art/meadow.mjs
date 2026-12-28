// Draws the green hill and blue sky on the computer's desktop.
// node meadow.mjs <out.ppm>, then icons.py turns it into public/desktop/meadow.png
import { writeFileSync } from 'fs'
const W = 640, H = 400
const hash = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296 }
const S = (t) => t * t * (3 - 2 * t)
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = S(x - i), v = S(y - j); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v }
const fbm = (x, y, o = 5) => { let s = 0, a = 0.5, t = 0; for (let k = 0; k < o; k++) { s += a * noise(x, y); t += a; a *= 0.5; x = x * 2.03 + 17; y = y * 2.03 + 31 } return s / t }
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const smooth = (a, b, v) => S(clamp((v - a) / (b - a)))
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)
const ramp = (stops, t) => { t = clamp(t); for (let i = 1; i < stops.length; i++) if (t <= stops[i][0]) return mix(stops[i - 1][1], stops[i][1], (t - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0])); return stops.at(-1)[1] }
const SKY = [[0, '#1d5fc4'], [0.35, '#3f86dc'], [0.7, '#7fb4ec'], [1, '#c6e0f4']].map(([t, h]) => [t, hex(h)])
const GRASS = [[0, '#1f5a22'], [0.25, '#35801f'], [0.5, '#5aa527'], [0.75, '#86c637'], [1, '#bfe35c']].map(([t, h]) => [t, hex(h)])
const bump = (x, c, w) => Math.exp(-(((x - c) / w) ** 2))
// Ridges, as heights in pixels down the picture
const far = (x) => 262 - 14 * bump(x, 90, 80) - 9 * bump(x, 190, 50) - 12 * bump(x, 20, 40) + 5 * noise(x / 14, 3)
const back = (x) => 286 - 82 * bump(x, 450, 230) + 10 * bump(x, 120, 90)
const front = (x) => 352 - 62 * bump(x, 70, 230) + 22 * bump(x, 430, 170)
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
const out = Buffer.alloc(W * H * 3)
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  let c
  const f = front(x), b = back(x), m = far(x)
  if (y > f || y > b) {
    const near = y > f
    const top = near ? f : b, ridge = near ? front : back
    const d = y - top
    const slope = (ridge(x + 3) - ridge(x - 3)) / 6            // up to the right is dark, down to the right is lit
    let l = (near ? 0.6 : 0.68) - slope * 0.5
    l += 0.17 * Math.exp(-d / 16)                              // sun along the ridge
    l -= clamp(d / (near ? 90 : 170)) * 0.3
    const s = 1 + d / 60                                       // grass gets bigger as it comes closer
    l -= 0.3 * smooth(0.48, 0.72, fbm(x / 150 + (near ? 5 : 9), y / 36 + 2, 3))   // shadows of clouds
    l += (fbm(x / (5 * s), y / (2.2 * s), 3) - 0.5) * 0.24
    l += (hash(x, y) - 0.5) * 0.1
    c = ramp(GRASS, l)
  } else if (y > m) {
    c = mix(hex('#5d86b8'), hex('#8fb4d4'), clamp((y - m) / 26) * 0.8 + noise(x / 9, y / 5) * 0.2)
  } else {
    const t = y / 275
    c = ramp(SKY, t)
    // Puffy clouds with flat, shaded undersides, and thin streaks above them
    const n = fbm(x / 95 + 3.1, y / 42 + 6.4, 6), under = fbm(x / 95 + 3.1, (y + 9) / 42 + 6.4, 6)
    const cover = smooth(0.53, 0.66, n + 0.05 * bump(y, 130, 60) - 0.16 * bump(x, 60, 90) * bump(y, 60, 60))
    const wisp = smooth(0.52, 0.8, fbm(x / 170 + y / 60, y / 13 + 40, 5)) * 0.4
    c = mix(c, [236, 245, 252], wisp * (1 - t * 0.5))
    c = mix(c, mix([255, 254, 248], [176, 200, 228], clamp((n - under) * -5 + 0.25)), cover * 0.95)
  }
  // Few colours and a dot pattern, like a 256-colour screen
  const q = 17, th = (BAYER[(y % 4) * 4 + (x % 4)] + 0.5) / 16 - 0.5
  c.forEach((v, i) => (out[(y * W + x) * 3 + i] = clamp(Math.round(v / q + th * 0.9) * q, 0, 255)))
}
writeFileSync(process.argv[2], Buffer.concat([Buffer.from(`P6 ${W} ${H} 255\n`), out]))
