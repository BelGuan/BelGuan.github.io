import '@fontsource/atkinson-hyperlegible'
import '@fontsource/jersey-15'
import * as THREE from 'three'
import { Painter } from './post.js'
import { buildRoom } from './room.js'
import { styles } from './styles.js'
import scene from '../src/scene-lowpoly.json'

const $ = (s) => document.querySelector(s)
const stage = $('#stage')
const painter = new Painter()
const rooms = {}
const room = (s) => (rooms[s.name] ??= buildRoom(s))
const camera = new THREE.PerspectiveCamera(30, 1.6, 1, 200)

let look = [0, 0]
function aim(s, [x, y] = [0, 0]) {
  if (s.diorama) {
    const a = 0.62 + x * 0.35
    camera.fov = 24.5
    camera.position.set(Math.sin(a) * 66 + 0, 27 - y * 8, Math.cos(a) * 66)
    camera.lookAt(-0.4, -0.5, 6.4)
  } else {
    camera.fov = 26
    camera.position.set(x * 2.4, 6.2 - y * 1.2, 34)
    camera.lookAt(0, 4.75, 0)
  }
  camera.updateProjectionMatrix()
}

let current
const view = document.createElement('canvas')
stage.append(view)
const frame = document.createElement('iframe')
frame.title = 'The room'
stage.append(frame)

// A small picture of a style that already works as a page
const load = (src) => new Promise((ok) => Object.assign(new Image(), { src, onload() { ok(this) } }))
async function collage(s, to) {
  const back = await load(`${s.pictures}/wide-night.webp`)
  const [w, h] = [960, 600]
  const tall = (w * 2736) / 2652 // the picture is wider than the room it shows
  const top = h - tall * 0.99
  to.width = w
  to.height = h
  const g = to.getContext('2d')
  g.drawImage(back, (-1251 / 2652) * w, top, (5154 / 2652) * w, tall)
  for (const name of ['clock', 'plant', 'brushes', 'computer', 'radio', 'lamp', 'cat', 'frog', 'bunny', 'camera-box', 'camera-folding', 'camera-polaroid']) {
    const img = await load(`${s.pictures}/${name}-night.webp`)
    const [x, y, across] = scene.wide.at[name].map((n) => n / 100)
    g.drawImage(img, x * w, top + y * tall, across * w, (across * w * img.height) / img.width)
  }
}
function paint() {
  if (current.page) return
  const r = stage.getBoundingClientRect()
  if (!r.width) return
  const r0 = room(current)
  r0.setTime(new Date())
  aim(current, look)
  const scale = Math.min(2, 1700 / r.width)
  copy(painter.draw(current, r0, camera, r.width, r.height, scale), view, current)
}
function copy(from, to, s) {
  to.width = from.width
  to.height = from.height
  to.style.imageRendering = s.name === 'pixel' ? 'pixelated' : 'auto'
  to.getContext('2d').drawImage(from, 0, 0)
}

function show(s) {
  current = s
  frame.hidden = !s.page
  view.hidden = !!s.page
  if (!s.page) frame.removeAttribute('src')
  else if (frame.getAttribute('src') !== s.page) frame.src = s.page
  $('h2').textContent = s.title
  $('#about p').textContent = s.text
  document.querySelectorAll('#all button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.name === s.name))
  history.replaceState(null, '', '#' + s.name)
  paint()
}

for (const s of styles) {
  const li = document.createElement('li')
  li.innerHTML = `<button data-name="${s.name}"><canvas></canvas><b>${s.title}</b></button>`
  li.firstChild.onclick = () => {
    show(s)
    stage.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }
  $('#all').append(li)
}
$('#next').onclick = () => show(styles[(styles.indexOf(current) + 1) % styles.length])

let queued
const redraw = () => (queued ??= requestAnimationFrame(() => ((queued = null), paint())))
stage.onpointermove = (e) => {
  const r = stage.getBoundingClientRect()
  look = [((e.clientX - r.x) / r.width) * 2 - 1, ((e.clientY - r.y) / r.height) * 2 - 1]
  redraw()
}
stage.onpointerleave = () => ((look = [0, 0]), redraw())
addEventListener('resize', redraw)

show(styles.find((s) => '#' + s.name === location.hash) ?? styles[0])
// Small pictures, one per frame so the page stays quick
for (const s of styles) {
  await new Promise((r) => setTimeout(r, 30))
  if (s.page) {
    collage(s, document.querySelector(`[data-name=${s.name}] canvas`))
    continue
  }
  room(s).setTime(new Date())
  aim(s)
  copy(painter.draw(s, room(s), camera, 480, 300, 2), document.querySelector(`[data-name=${s.name}] canvas`), s)
}
paint()
setInterval(() => document.hidden || redraw(), 1000)
window.ready = true
