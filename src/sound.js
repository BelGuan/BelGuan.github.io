// Real recordings, played through Web Audio. Browsers only allow sound after
// the visitor has clicked or pressed a key, so until then everything is silent.
const FILES = {
  lampOn: '/sounds/lamp-on.mp3',
  lampOff: '/sounds/lamp-off.mp3',
  roll1: '/sounds/roll-1.wav',
  roll2: '/sounds/roll-2.wav',
  roll3: '/sounds/roll-3.wav',
  shirt1: '/sounds/shirt-1.wav',
  shirt2: '/sounds/shirt-2.wav',
}

// Everything goes through this one volume. Turn it up or down here.
const VOLUME = 1

// One push of the chair each: wheels on a wooden floor, already muffled
const ROLLS = ['roll1', 'roll2', 'roll3']
const SHIRTS = ['shirt1', 'shirt2']
const WHEELS_LEVEL = 0.18
const SHIRT_LEVEL = 0.08
const PUSH_SECONDS = 0.75 // how long one push lasts
const REST_SECONDS = 0.3 // the pause before the next, if you keep scrolling

const buffers = {}
let ctx
let out
let chair // the current push of the chair, while it is moving
let turn = 0

let muted = false
try {
  muted = localStorage.getItem('muted') === 'yes'
} catch {}
export const isMuted = () => muted

export function setMuted(value) {
  muted = value
  try {
    localStorage.setItem('muted', value ? 'yes' : 'no')
  } catch {}
  if (muted) stopChair()
}

export function loadSounds() {
  if (ctx || !window.AudioContext) return
  ctx = new AudioContext()
  out = ctx.createGain()
  out.gain.value = VOLUME
  cassette(out).connect(ctx.destination)
  for (const [name, url] of Object.entries(FILES)) {
    fetch(url)
      .then((r) => r.arrayBuffer())
      .then((data) => ctx.decodeAudioData(data))
      .then((buffer) => (buffers[name] = buffer))
      .catch(() => {}) // no sound is fine, the room still works
  }
  const wake = () => ctx.resume()
  for (const event of ['pointerdown', 'pointerup', 'keydown']) addEventListener(event, wake)
}

// Makes everything sound like it comes off an old tape in a small warm room:
// no sharp top, a slow wobble in pitch, and a short dark echo.
function cassette(input) {
  const thin = ctx.createBiquadFilter()
  thin.type = 'highpass'
  thin.frequency.value = 90
  const dark = ctx.createBiquadFilter()
  dark.type = 'lowpass'
  dark.frequency.value = 600
  dark.Q.value = -3 // rolls off gradually, with no ringing

  const tape = ctx.createDelay(0.1)
  tape.delayTime.value = 0.012
  const wobble = ctx.createOscillator()
  const depth = ctx.createGain()
  wobble.frequency.value = 0.9
  depth.gain.value = 0.0024
  wobble.connect(depth).connect(tape.delayTime)
  wobble.start()

  const seconds = 0.3
  const echo = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate)
  const data = echo.getChannelData(0)
  let smooth = 0
  for (let i = 0; i < data.length; i++) {
    smooth += 0.12 * (Math.random() * 2 - 1 - smooth)
    data[i] = smooth * (1 - i / data.length) ** 3
  }
  const room = ctx.createConvolver()
  room.buffer = echo
  const wet = ctx.createGain()
  wet.gain.value = 0.25

  const mix = ctx.createGain()
  input.connect(thin).connect(dark).connect(tape).connect(mix)
  tape.connect(room).connect(wet).connect(mix)
  return mix
}

// One light flick. It skips the cassette on purpose: slowed down and muffled,
// a switch sounds like a footstep.
export async function playLamp(on) {
  if (muted || !ctx) return
  await ctx.resume()
  const buffer = buffers[on ? 'lampOn' : 'lampOff']
  if (!buffer) return
  const now = ctx.currentTime
  const source = ctx.createBufferSource()
  const thin = ctx.createBiquadFilter()
  const soft = ctx.createBiquadFilter()
  const gain = ctx.createGain()
  source.buffer = buffer
  thin.type = 'highpass' // no thud
  thin.frequency.value = 900
  soft.type = 'lowpass' // no harsh edge
  soft.frequency.value = 5500
  const level = on ? 0.3 : 0.4
  gain.gain.setValueAtTime(level, now)
  gain.gain.setTargetAtTime(0, now + 0.02, 0.015)
  source.connect(thin).connect(soft).connect(gain).connect(ctx.destination)
  source.start(now, 0.16, 0.1) // skip the quiet before the click
}

function play(name, level, target) {
  const source = ctx.createBufferSource()
  const gain = ctx.createGain()
  source.buffer = buffers[name]
  source.playbackRate.value = 0.86 + Math.random() * 0.08 // never quite the same twice
  gain.gain.value = level
  source.connect(gain).connect(target)
  source.start()
  return source
}

// A push: the wheels roll over the boards while your clothes shift in the seat
function push(which = turn++) {
  const now = ctx.currentTime
  const gain = ctx.createGain() // follows how fast you scroll
  gain.gain.value = 0.5
  const swell = ctx.createGain() // rises and falls once
  swell.gain.setValueAtTime(0, now)
  swell.gain.linearRampToValueAtTime(1, now + PUSH_SECONDS * 0.4)
  swell.gain.setTargetAtTime(0, now + PUSH_SECONDS * 0.5, PUSH_SECONDS * 0.13)
  gain.connect(swell).connect(out)
  const roll = ROLLS[which % ROLLS.length]
  const shirt = SHIRTS[which % SHIRTS.length]
  const sources = [play(roll, WHEELS_LEVEL, gain), play(shirt, SHIRT_LEVEL, gain)]
  for (const source of sources) source.stop(now + PUSH_SECONDS * 1.3)
  return { gain, nextAt: now + PUSH_SECONDS + REST_SECONDS }
}

function stopChair() {
  if (!chair) return
  chair.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.12)
  if (ctx.currentTime > chair.nextAt) chair = null
}

// One whole push on its own, for sitting down at the computer and for rolling
// back to the desk. Always the same recording, so the two match.
export function scootChair() {
  if (muted || !ctx || ctx.state !== 'running') return
  if (!buffers[ROLLS[0]] || !buffers[SHIRTS[0]]) return
  stopChair()
  push(0).gain.gain.value = 0.9
}

// speed: 0 (still) to 1 (rolling fast). Call it as the speed changes. Keep
// moving and one short push follows another, like scooting closer.
export function rollChair(speed) {
  if (muted || !ctx || ctx.state !== 'running') return
  if (speed < 0.02) return stopChair()
  if ([...ROLLS, ...SHIRTS].some((name) => !buffers[name])) return
  if (!chair || ctx.currentTime > chair.nextAt) {
    if (speed < 0.08) return // the last of a glide is too slow to hear
    chair = push()
  }
  chair.gain.gain.setTargetAtTime(0.35 + 0.65 * Math.sqrt(speed), ctx.currentTime, 0.1)
}
