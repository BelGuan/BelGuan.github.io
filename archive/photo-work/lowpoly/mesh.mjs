// Finds the flat-coloured triangles that best match a picture in both lights.
// node mesh.mjs <raw in> <json out> <w> <h> <channels> <triangles>
import fs from 'fs'
import Delaunator from 'delaunator'
const [, , src, out, W_, H_, C_, T_] = process.argv
const W = +W_, H = +H_, C = +C_, TARGET = +T_
const raw = fs.readFileSync(src)
// Running totals along each row make any triangle's average cheap to look up
const S = new Float64Array((W + 1) * H * C), Q = new Float64Array((W + 1) * H)
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const a = y * (W + 1) + x, p = (y * W + x) * C
  let q = 0
  for (let c = 0; c < C; c++) { const v = raw[p + c]; S[(a + 1) * C + c] = S[a * C + c] + v; q += v * v }
  Q[a + 1] = Q[a] + q
}
const sum = new Float64Array(C)
let N = 0
function sse(ax, ay, bx, by, cx, cy) {
  sum.fill(0); N = 0; let q = 0
  let t
  if (ay > by) (t = ax, ax = bx, bx = t, t = ay, ay = by, by = t)
  if (by > cy) (t = bx, bx = cx, cx = t, t = by, by = cy, cy = t)
  if (ay > by) (t = ax, ax = bx, bx = t, t = ay, ay = by, by = t)
  const y0 = Math.max(0, Math.ceil(ay - .5)), y1 = Math.min(H - 1, Math.ceil(cy - .5) - 1)
  for (let y = y0; y <= y1; y++) {
    const Y = y + .5
    let l = ax + (cx - ax) * (Y - ay) / (cy - ay)
    let r = Y < by ? ax + (bx - ax) * (Y - ay) / (by - ay) : bx + (cx - bx) * (Y - by) / (cy - by || 1)
    if (l > r) (t = l, l = r, r = t)
    const x0 = Math.max(0, Math.ceil(l - .5)), x1 = Math.min(W, Math.ceil(r - .5))
    if (x1 <= x0) continue
    const A = y * (W + 1) + x0, B = y * (W + 1) + x1
    N += x1 - x0; q += Q[B] - Q[A]
    for (let c = 0; c < C; c++) sum[c] += S[B * C + c] - S[A * C + c]
  }
  if (!N) return 0
  let m = 0
  for (let c = 0; c < C; c++) m += sum[c] * sum[c]
  return q - m / N
}
// How strongly the picture changes at each pixel, slightly blurred
const G = new Float32Array(W * H)
for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) {
  let g = 0
  for (let c = 0; c < C; c++) {
    const v = (dx, dy) => raw[((y + dy) * W + x + dx) * C + c]
    g += Math.abs(v(2, 0) + v(1, 0) - v(-1, 0) - v(-2, 0)) + Math.abs(v(0, 2) + v(0, 1) - v(0, -1) - v(0, -2))
  }
  G[y * W + x] = g
}
let pts = []
const step = Math.max(W, H) / 14, nx = Math.max(2, Math.round(W / step)), ny = Math.max(2, Math.round(H / step))
let seed = 7
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
  const ex = i === 0 || i === nx, ey = j === 0 || j === ny
  pts.push([(i + (ex ? 0 : (rnd() - .5) * .7)) * W / nx, (j + (ey ? 0 : (rnd() - .5) * .7)) * H / ny])
}
const tri = () => Delaunator.from(pts).triangles
const cost = (a, b, c) => {
  const area = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2
  const per = (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (b[0] - c[0]) ** 2 + (b[1] - c[1]) ** 2 + (c[0] - a[0]) ** 2 + (c[1] - a[1]) ** 2
  return sse(...a, ...b, ...c) + 900 * per / Math.max(area, .5) // the extra keeps out needles
}
let T
const area2 = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
function relax(rounds, reach) {
  T = Array.from(tri())
  const ring = pts.map(() => [])
  T.forEach((v, i) => ring[v].push((i / 3) | 0))
  for (let r = 0; r < rounds; r++) {
    const d = reach * (1 - r / rounds * .7)
    pts.forEach((p, i) => {
      const bx = p[0] <= 0 || p[0] >= W, by = p[1] <= 0 || p[1] >= H
      if (bx && by) return
      const total = () => { let s = 0; for (const t of ring[i]) s += cost(pts[T[t * 3]], pts[T[t * 3 + 1]], pts[T[t * 3 + 2]]); return s }
      const sign = ring[i].map((t) => Math.sign(area2(pts[T[t * 3]], pts[T[t * 3 + 1]], pts[T[t * 3 + 2]])))
      let best = total(), bestP = [p[0], p[1]]
      const [ox, oy] = p, turn = rnd() * 6
      for (let k = 0; k < 6; k++) {
        const a = turn + k * 1.047, m = d * (.4 + rnd() * .8)
        p[0] = bx ? ox : Math.min(W - 1, Math.max(1, ox + Math.cos(a) * m))
        p[1] = by ? oy : Math.min(H - 1, Math.max(1, oy + Math.sin(a) * m))
        if (ring[i].some((t, n) => area2(pts[T[t * 3]], pts[T[t * 3 + 1]], pts[T[t * 3 + 2]]) * sign[n] < 1)) continue
        const s = total()
        if (s < best) (best = s, bestP = [p[0], p[1]])
      }
      p[0] = bestP[0]; p[1] = bestP[1]
    })
  }
}
// Add corners where the picture is worst matched, a few percent at a time
while (true) {
  const t = tri(), n = t.length / 3
  if (n >= TARGET) break
  const errs = []
  for (let i = 0; i < n; i++) { const [a, b, c] = [pts[t[i * 3]], pts[t[i * 3 + 1]], pts[t[i * 3 + 2]]]; errs.push([sse(...a, ...b, ...c) / Math.max(N, 12) ** .4, i]) /* small busy spots count for more */ }
  errs.sort((a, b) => b[0] - a[0])
  const add = Math.min(Math.ceil(n * .22), Math.ceil((TARGET - n) / 2) + 1)
  for (const [, i] of errs.slice(0, add)) {
    const [a, b, c] = [pts[t[i * 3]], pts[t[i * 3 + 1]], pts[t[i * 3 + 2]]]
    let best = -1, at
    for (let k = 0; k < 40; k++) {
      let u = rnd(), v = rnd(); if (u + v > 1) (u = 1 - u, v = 1 - v)
      const w = 1 - u - v
      const x = a[0] * u + b[0] * v + c[0] * w, y = a[1] * u + b[1] * v + c[1] * w
      const g = (G[(y | 0) * W + (x | 0)] + 20) * Math.min(u, v, w)
      if (g > best) (best = g, at = [x, y])
    }
    pts.push(at)
  }
  relax(1, Math.sqrt(W * H / n) * .35)
}
for (let k = 0; k < 4; k++) relax(5, Math.sqrt(W * H / TARGET) * (.5 - k * .1))
const tris = []
for (let i = 0; i < T.length; i += 3) {
  const [a, b, c] = [pts[T[i]], pts[T[i + 1]], pts[T[i + 2]]]
  sse(...a, ...b, ...c)
  if (N) tris.push([...a, ...b, ...c].map((n) => +n.toFixed(2)).concat(Array.from(sum, (v) => +(v / N).toFixed(1))))
}
fs.writeFileSync(out, JSON.stringify(tris))
console.log(out.split(/[\\/]/).pop(), tris.length)
