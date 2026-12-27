// Writes the radio's songs. Every note and every sound is made here, from maths.
//   node compose.mjs <song> <folder>   ->  <folder>/<song>.wav
import { writeFileSync, mkdirSync } from 'fs'
const SR = 44100, TAU = Math.PI * 2, { sin, exp, min, max, abs, floor, round, PI } = Math
let seed = 7
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
const noise = () => rnd() * 2 - 1
const hz = (m) => 440 * 2 ** ((m - 69) / 12)
const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
const pc = (n) => PC[n[0]] + (n[1] === '#' ? 1 : n[1] === 'b' ? -1 : 0)
const midi = (n) => pc(n) + 12 * (+n.at(-1) + 1)

// ---------- Songs. Notes are name+octave:beats, r is a rest, | is a bar line ----------
const SONGS = {
  'frog-weather': { // a warm village afternoon
    bpm: 96, beats: 4, swing: 0.6, cut: 7500, wobble: 0.7, form: 'iAABACA', comp: 'guitar', bass: 'walk', drums: 'shaker',
    leads: { A: ['marimba', 'whistle', 'whistle'], B: ['whistle'], C: ['marimba'] },
    A: ['Fmaj7 | Am7 D7 | Gm7 | C7 | Fmaj7 | Am7 D7 | Gm7 C7 | F6', `A4:1 C5:.5 A4:.5 r:.5 C5:.5 D5:1 | E5:1 C5:.5 E5:.5 D5:1 A4:.5 F#4:.5 | G4:1 Bb4:.5 D5:.5 F5:1.5 D5:.5 | E5:1.5 D5:.5 C5:1 r:1 |
      A4:1 C5:.5 A4:.5 r:.5 C5:.5 F5:1 | E5:1 G5:.5 E5:.5 D5:1 C5:.5 A4:.5 | Bb4:.5 D5:.5 F5:.5 D5:.5 E5:1 G4:1 | F5:2 r:2`],
    B: ['Bbmaj7 | Am7 | Gm7 C7 | Fmaj7 | Bbmaj7 | Am7 D7 | Gm7 | C7', `D5:1.5 F5:.5 A5:2 | G5:1 E5:.5 C5:.5 E5:2 | D5:1 Bb4:.5 D5:.5 E5:1 C5:1 | A4:3 r:1 |
      D5:1.5 F5:.5 A5:1 G5:.5 F5:.5 | E5:1 C5:1 D5:1 F#5:1 | G5:1.5 F5:.5 D5:1 Bb4:1 | C5:1 D5:.5 E5:.5 G5:2`],
    C: ['Bbmaj7 | Am7 | Gm7 C7 | Fmaj7 | Bbmaj7 | Am7 D7 | Gm7 | C7', `F5:.5 D5:.5 Bb4:.5 D5:.5 F5:1 r:1 | E5:.5 C5:.5 A4:.5 C5:.5 E5:1 r:1 | D5:.5 Bb4:.5 G4:.5 Bb4:.5 C5:1 E5:1 | C5:2 r:2 |
      F5:.5 D5:.5 Bb4:.5 D5:.5 A5:1 r:1 | G5:.5 E5:.5 C5:.5 E5:.5 F#5:1 D5:1 | F5:1 D5:.5 Bb4:.5 G4:1 Bb4:1 | C5:.5 E5:.5 G5:1 r:2`], end: 'Fmaj7',
  },
  'headphone-cat': { // lofi jazz, half asleep
    bpm: 78, beats: 4, swing: 0.62, cut: 4800, wobble: 1.5, crackle: 1, form: 'iAABA', comp: 'rhodes', bass: 'lazy', drums: 'lofi',
    leads: { A: ['vibes', 'vibes', 'whistle'], B: ['vibes'] },
    A: ['Fm9 | Bb9 | Ebmaj9 | Cm9 | Fm9 | Bb9 | Ebmaj9 | C7', `r:1 C5:.5 Eb5:.5 G5:1.5 Eb5:.5 | F5:1 D5:1 r:2 | r:1 Bb4:.5 D5:.5 F5:1 G5:1 | Eb5:2.5 r:1.5 |
      r:1 C5:.5 Eb5:.5 Ab5:1.5 G5:.5 | F5:.5 G5:.5 F5:.5 D5:.5 C5:2 | Bb4:1 D5:.5 F5:.5 G5:2 | E5:1.5 C5:.5 Bb4:1 r:1`],
    B: ['Abmaj7 | Gm7 | Fm7 | Bb9 | Abmaj7 | Gm7 C7 | Fm7 Bb9 | Ebmaj9', `C5:1 Eb5:1 G5:2 | F5:1 D5:1 Bb4:2 | Ab4:.5 C5:.5 Eb5:1 F5:1 Eb5:1 | D5:2.5 r:1.5 |
      C5:1 Eb5:1 G5:1 Bb5:1 | G5:1 F5:1 E5:1 C5:1 | Eb5:1 C5:.5 Ab4:.5 D5:1 F5:1 | Bb4:2 r:2`], end: 'Ebmaj9',
  },
  'plaza-day': { // a bouncy game menu
    bpm: 112, beats: 4, cut: 8000, wobble: 0.4, form: 'iAABABA', comp: 'stabs', bass: 'bossa', drums: 'bossa',
    leads: { A: ['marimba', 'pluck', 'marimba', 'pluck'], B: ['vibes', 'whistle'] },
    A: ['Gmaj7 | Gmaj7 | Am7 | D7 | Bm7 | Em7 | Am7 | D7', `D5:.5 r:.5 B4:.5 D5:.5 r:.5 G5:.5 F#5:.5 E5:.5 | D5:1 r:.5 B4:.5 A4:.5 B4:.5 r:1 | C5:.5 r:.5 A4:.5 C5:.5 r:.5 E5:.5 D5:.5 C5:.5 | A4:1 r:.5 F#4:.5 A4:.5 C5:.5 r:1 |
      D5:.5 r:.5 B4:.5 D5:.5 r:.5 F#5:.5 A5:.5 F#5:.5 | G5:1 r:.5 E5:.5 D5:.5 B4:.5 r:1 | C5:.5 r:.5 E5:.5 C5:.5 r:.5 A4:.5 B4:.5 C5:.5 | D5:.5 r:.5 F#5:.5 r:.5 A5:1 r:1`],
    B: ['Cmaj7 | Bm7 | Am7 | Gmaj7 | Cmaj7 | Bm7 E7 | Am7 | D7', `E5:1.5 G5:.5 B5:2 | A5:1.5 F#5:.5 D5:2 | C5:1.5 E5:.5 G5:2 | F#5:1 D5:1 B4:2 |
      E5:1.5 G5:.5 B5:1 A5:1 | F#5:1 D5:1 G#5:1 B5:1 | A5:1.5 G5:.5 E5:1 C5:1 | D5:1 E5:.5 F#5:.5 A5:2`], end: 'Gmaj7',
  },
  'save-point': { // an old handheld game, kept soft
    bpm: 100, beats: 4, intro: 2, cut: 5200, wobble: 0.5, form: 'iAABABA', comp: 'arp', bass: 'chip', drums: 'chip', exact: true,
    leads: { A: ['pulse', 'pulse', 'pulse', 'musicbox'], B: ['pulse'] },
    A: ['Gmaj7 | A | F#m7 | Bm7 | Gmaj7 | A | D | D', `F#5:1 D5:.5 B4:.5 D5:1 F#5:1 | E5:1.5 C#5:.5 A4:1 C#5:1 | C#5:1 A4:.5 C#5:.5 E5:1 F#5:1 | D5:2 F#4:.5 B4:.5 C#5:.5 D5:.5 |
      F#5:1 D5:.5 F#5:.5 B5:1 A5:1 | E5:1 A5:1 C#5:1 E5:1 | D5:1.5 E5:.5 F#5:1 A4:1 | D5:2 r:2`],
    B: ['Bm7 | F#m7 | Gmaj7 | D | Em7 | F#m7 | Gmaj7 | A', `B4:.5 D5:.5 F#5:1 F#5:.5 E5:.5 D5:1 | C#5:.5 E5:.5 A5:1 A5:.5 F#5:.5 E5:1 | D5:.5 F#5:.5 B5:1 A5:.5 F#5:.5 D5:1 | F#5:2 A4:1 D5:1 |
      G5:1.5 F#5:.5 E5:1 B4:1 | A5:1.5 F#5:.5 E5:1 C#5:1 | B5:1 A5:.5 F#5:.5 D5:1 F#5:1 | E5:3 r:1`], end: 'D',
  },
  'brave-little-frog': { // a final battle you are going to win: tense, then hopeful
    bpm: 152, beats: 4, shift: -3, intro: 4, cut: 6000, wobble: 0.3, form: 'iABCABCC', comp: 'hero', bass: 'drive', drums: 'hero', exact: true,
    leads: { A: ['pulse', 'brass'], B: ['pulse'], C: ['pulse', 'brass', 'pulse'] },
    A: ['Am | F | G | Em | Am | F | G | E', `A4:.5 C5:.5 E5:1 D5:.5 C5:.5 D5:1 | C5:1.5 A4:.5 F4:1 A4:1 | B4:.5 C5:.5 D5:1 C5:.5 B4:.5 G4:1 | B4:2 G4:1 B4:1 |
      A4:.5 C5:.5 E5:1 D5:.5 C5:.5 E5:1 | F5:1.5 E5:.5 C5:1 A4:1 | G4:.5 B4:.5 D5:1 G5:1 F5:.5 D5:.5 | E5:2 G#4:1 B4:1`],
    B: ['F | G | Em | Am | F | G | C | G', `A4:.5 C5:.5 F5:.5 C5:.5 A5:1 G5:.5 F5:.5 | G5:1 D5:.5 B4:.5 D5:1 G5:1 | E5:.5 G5:.5 B5:1 G5:.5 E5:.5 B4:1 | C5:1 E5:1 A5:2 |
      A5:.5 G5:.5 F5:.5 A5:.5 C6:1 A5:1 | B5:1 G5:.5 D5:.5 G5:1 B5:1 | C6:1.5 B5:.5 G5:1 E5:1 | D5:1 G5:1 A5:.5 B5:.5 D6:1`],
    C: ['C | G | Am | F | C | G | F | G', `E5:1.5 G5:.5 C6:1 B5:.5 A5:.5 | G5:1.5 D5:.5 G5:1 B5:1 | A5:1.5 C6:.5 E6:1 D6:.5 C6:.5 | A5:2 F5:1 A5:1 |
      G5:1.5 E5:.5 C6:1 D6:1 | B5:1.5 G5:.5 D6:1 B5:1 | C6:1 A5:.5 F5:.5 A5:1 C6:1 | B5:1 D6:1 G5:2`], end: 'C',
  },
  'harbour-strut': { // a cool port town: funky bass, brass and a head-nod beat
    bpm: 104, beats: 4, intro: 4, cut: 6500, wobble: 0.4, form: 'iAABABA', comp: 'clav', bass: 'funk', drums: 'break',
    leads: { A: ['brass', 'brass', 'reed', 'brass'], B: ['strings', 'whistle'] },
    A: ['Cm7 | F7 | Cm7 | F7 | Cm7 | F7 | Abmaj7 | G7', `r:.5 C5:.25 Eb5:.25 G5:.75 F5:.25 Eb5:.5 F5:.5 C5:1 | r:.5 A4:.25 C5:.25 Eb5:.75 D5:.25 C5:.5 A4:.5 F4:1 | r:.5 C5:.25 Eb5:.25 G5:.75 Bb5:.25 G5:.5 F5:.5 Eb5:1 | F5:.5 Eb5:.5 C5:.5 A4:.5 C5:2 |
      r:.5 C5:.25 Eb5:.25 G5:.75 F5:.25 Eb5:.5 F5:.5 G5:1 | A5:.5 G5:.5 F5:.5 Eb5:.5 F5:1 C5:1 | Eb5:.75 C5:.75 Ab4:.5 C5:1 Eb5:1 | D5:.75 B4:.75 G4:.5 B4:1 D5:1`],
    B: ['Abmaj7 | Bb | Gm7 | Cm7 | Abmaj7 | Bb | Cm7 | G7', `C5:1 Eb5:1 G5:2 | F5:1.5 D5:.5 Bb4:2 | Bb4:1 D5:1 F5:1 G5:1 | Eb5:3 r:1 |
      C5:1 Eb5:1 G5:1 C6:1 | Bb5:1.5 F5:.5 D5:2 | Eb5:1 G5:1 C6:1 Bb5:1 | B5:2 G5:1 D5:1`], end: 'Cm7',
  },
  'sunday-errands': { // pottering about a little town
    bpm: 120, beats: 4, intro: 2, swing: 0.6, cut: 7500, wobble: 0.7, form: 'iAABABA', comp: 'guitar', bass: 'walk', drums: 'shaker',
    leads: { A: ['reed', 'marimba', 'reed', 'whistle'], B: ['whistle', 'reed'] },
    A: ['Cmaj7 | A7 | Dm7 | G7 | Em7 | A7 | Dm7 G7 | C6', `E5:.5 G5:.5 r:.5 E5:.5 C5:.5 D5:.5 E5:1 | C#5:.5 E5:.5 r:.5 C#5:.5 A4:1 r:1 | D5:.5 F5:.5 r:.5 D5:.5 A4:.5 B4:.5 C5:1 | B4:1 D5:.5 G5:.5 F5:1 r:1 |
      G5:.5 E5:.5 r:.5 G5:.5 B5:1 G5:1 | A5:.5 G5:.5 E5:.5 C#5:.5 E5:1 r:1 | F5:.5 D5:.5 A4:.5 C5:.5 B4:1 D5:1 | C5:1 r:.5 G4:.5 C5:1 r:1`],
    B: ['Fmaj7 | Fm6 | Em7 | A7 | Dm7 | G7 | Cmaj7 | G7', `A5:1.5 G5:.5 E5:1 C5:1 | Ab5:1.5 G5:.5 F5:1 D5:1 | G5:1.5 E5:.5 B4:2 | C#5:1 E5:.5 G5:.5 A5:1 r:1 |
      F5:1.5 E5:.5 D5:1 A4:1 | B4:.5 D5:.5 F5:.5 A5:.5 G5:1 F5:1 | E5:3 r:1 | D5:.5 B4:.5 G4:.5 B4:.5 D5:1 r:1`], end: 'Cmaj7',
  },
  'goodnight-bunny': { // a music box waltz
    bpm: 88, beats: 3, cut: 6000, wobble: 1.3, crackle: 0.5, form: 'iAABABA', comp: 'waltz', bass: 'waltz', drums: 'brush',
    leads: { A: ['musicbox', 'musicbox', 'whistle', 'musicbox'], B: ['musicbox', 'whistle'] },
    A: ['Cmaj7 | Em7 | Fmaj7 | G | Cmaj7 | Am7 | Dm7 | G7', `G4:1 E5:1 D5:.5 E5:.5 | B4:2 G4:1 | A4:1 C5:1 E5:1 | D5:2 r:1 | G4:1 E5:1 G5:1 | A5:1 E5:1 C5:1 | D5:1 F5:.5 E5:.5 D5:1 | B4:2 r:1`],
    B: ['Fmaj7 | Em7 | Dm7 | Cmaj7 | Fmaj7 | Em7 A7 | Dm7 | G7', `A5:2 G5:.5 E5:.5 | G5:2 B4:1 | F5:1 E5:.5 D5:.5 A4:1 | E5:2 r:1 | A5:1 C5:1 E5:1 | G5:1.5 C#5:1 E5:.5 | F5:1 D5:1 A4:1 | B4:1 D5:1 G5:1`], end: 'Cmaj7',
  },
}

// ---------- Reading the notation ----------
const KIND = { maj7: [4, 7, 11, 14], maj9: [4, 7, 11, 14], m7: [3, 7, 10], m9: [3, 7, 10, 14], 7: [4, 7, 10], 9: [4, 10, 14], 6: [4, 7, 9], m6: [3, 7, 9], m: [0, 3, 7], '': [0, 4, 7] }
const shift = SONGS[process.argv[2]]?.shift ?? 0
const chord = (name) => {
  const [, root, kind] = name.match(/^([A-G][#b]?)(.*)$/)
  if (!KIND[kind]) throw Error('chord ' + name)
  const r = (pc(root) + shift + 12) % 12
  // Notes all sit between F#3 and F4, so one chord slides gently into the next
  let v = KIND[kind].map((i) => 54 + ((((r + i - 54) % 12) + 12) % 12)).sort((a, b) => a - b)
  v = v.map((n, i) => (v[i + 1] - n === 1 ? n + 12 : n)).sort((a, b) => a - b)
  return { name, bass: 36 + ((r + 12 - 4) % 12) + 4 - 0, notes: v, pcs: [r, ...KIND[kind].map((i) => (r + i) % 12)].map((p) => (p + 12) % 12) }
}
function read(song, part) {
  const [ch, mel] = song[part]
  const chords = [], notes = []
  ch.split('|').forEach((bar, b) => {
    const names = bar.trim().split(/\s+/), len = song.beats / names.length
    names.forEach((n, i) => chords.push({ at: b * song.beats + i * len, len, ...chord(n) }))
  })
  mel.split('|').forEach((bar, b) => {
    let at = b * song.beats
    for (const t of bar.trim().split(/\s+/)) {
      const [n, l] = t.split(':')
      if (n !== 'r') notes.push({ at, len: +l, m: midi(n) + shift, n })
      at += +l
    }
    if (abs(at - (b + 1) * song.beats) > 1e-6) throw Error(`${part} bar ${b + 1} has the wrong length`)
  })
  const at = (t) => chords.findLast((c) => c.at <= t + 1e-6)
  for (const n of notes) { // long notes must not rub against the chord
    const c = at(n.at), p = n.m % 12
    if (n.len >= 1 && !c.pcs.includes(p) && c.pcs.includes((p + 11) % 12)) console.log(`  rubs: ${part} beat ${n.at} ${n.n} on ${c.name}`)
  }
  return { chords, notes, at, beats: chords.at(-1).at + chords.at(-1).len }
}

// ---------- Instruments: each gives back one note as samples ----------
const make = (sec, f) => { const o = new Float32Array(floor(sec * SR)); for (let i = 0; i < o.length; i++) o[i] = f(i / SR, i); return o }
const soft = (t, len, a, r) => min(1, t / a) * (t > len ? exp(-(t - len) / r) : 1)
const I = {
  rhodes: (m, len) => { const w = TAU * hz(m); return make(len + 0.7, (t) => sin(w * t + 1.1 * exp(-t * 3.5) * sin(w * t) + 0.12 * exp(-t * 14) * sin(w * 14 * t)) * exp(-t * 0.9) * soft(t, len, 0.006, 0.12)) },
  marimba: (m) => { const w = TAU * hz(m); return make(0.9, (t) => (sin(w * t) * exp(-t * 6) + 0.22 * sin(3.93 * w * t) * exp(-t * 18) + 0.05 * sin(9.2 * w * t) * exp(-t * 45)) * min(1, t / 0.003)) },
  vibes: (m, len) => { const w = TAU * hz(m); return make(len + 1, (t) => (sin(w * t) * exp(-t * 1.5) + 0.14 * sin(4 * w * t) * exp(-t * 6)) * (1 + 0.14 * sin(TAU * 4.6 * t)) * soft(t, len + 0.2, 0.005, 0.25)) },
  musicbox: (m) => { const w = TAU * hz(m + 12); return make(1.8, (t) => (sin(w * t) * exp(-t * 3) + 0.25 * sin(2.99 * w * t) * exp(-t * 8) + 0.07 * sin(5.6 * w * t) * exp(-t * 20)) * min(1, t / 0.002)) },
  whistle: (m, len) => {
    const w = TAU * hz(m); let ph = 0, b = 0
    return make(len + 0.25, (t) => {
      ph += (w / SR) * (1 + 0.0045 * min(1, max(0, t - 0.2) * 3) * sin(TAU * 5.1 * t) - 0.012 * exp(-t * 40))
      b += 0.2 * (noise() - b)
      return (sin(ph) + 0.16 * sin(2 * ph) + 0.05 * sin(3 * ph) + 0.05 * b) * soft(t, len * 0.92, 0.035, 0.05)
    })
  },
  pluck: (m, len) => { // a nylon string
    const p = SR / hz(m) - 0.5, n = floor(p), fr = p - n, s = new Float32Array(n + 2)
    let lp = 0
    for (let i = 0; i < s.length; i++) s[i] = lp += 0.35 * (noise() - lp)
    const mean = s.reduce((a, b) => a + b) / s.length
    let top = 0
    for (let i = 0; i < s.length; i++) top = max(top, abs((s[i] -= mean)))
    const size = floor((len + 0.6) * SR) , o = new Float32Array(size), get = (i) => (i < 0 ? 0 : o[i])
    for (let i = 0; i < size; i++) {
      const d = (k) => get(i - n - k) * (1 - fr) + get(i - n - k - 1) * fr
      o[i] = i < n ? s[i] / top : 0.996 * 0.5 * (d(0) + d(1))
    }
    for (let i = 0; i < size; i++) o[i] *= soft(i / SR, len, 0.002, 0.08) * 0.9
    return o
  },
  brass: (m, len) => { // opens up as it is blown
    const f = hz(m), H = []
    for (let k = 1; k <= 12 && k * f < 8000; k++) H.push(k)
    return make(len + 0.12, (t) => {
      const bright = 0.75 + 0.9 * exp(-max(0, t - 0.05) * 5) * min(1, t / 0.05), p = TAU * f * t + 0.03 * min(1, max(0, t - 0.25) * 4) * sin(TAU * 5.2 * t)
      let y = 0
      for (const k of H) y += (sin(k * p) / k) * exp(-(k - 1) * 0.34 / bright)
      return y * soft(t, len * 0.88, 0.022, 0.04)
    })
  },
  reed: (m, len) => { const w = TAU * hz(m); return make(len + 0.12, (t) => { const p = w * t + 0.03 * sin(TAU * 5 * t) * min(1, t * 3); return (sin(p) + 0.42 * sin(3 * p) + 0.16 * sin(5 * p) + 0.08 * sin(2 * p) + 0.05 * sin(7 * p)) * soft(t, len * 0.85, 0.02, 0.04) }) },
  strings: (m, len) => {
    const f = hz(m), H = []
    for (const d of [0.996, 1, 1.0045]) for (let k = 1; k <= 7 && k * f < 6000; k++) H.push([TAU * f * d * k, exp(-k * 0.3) / k, k * d * 9])
    return make(len + 0.4, (t) => { let y = 0; for (const [w, a, o] of H) y += a * sin(w * t + o); return y * 0.5 * soft(t, len, 0.09, 0.16) })
  },
  pulse: (m, len, duty = 0.25) => {
    const f = hz(m), H = []
    for (let k = 1; k <= 14 && k * f < 9000; k++) H.push([k, (sin(PI * k * duty) / k) * exp(-k * 0.09)])
    return make(len + 0.08, (t) => {
      const v = f * (1 + 0.004 * min(1, max(0, t - 0.25) * 4) * sin(TAU * 5.5 * t)) , p = TAU * f * t + (v / f - 1) * 6
      let y = 0
      for (const [k, a] of H) y += a * sin(k * p)
      return y * (0.55 + 0.45 * exp(-t * 4)) * soft(t, len * 0.88, 0.004, 0.03)
    })
  },
  chipbass: (m, len) => { const w = TAU * hz(m); return make(len + 0.05, (t) => (sin(w * t) - sin(3 * w * t) / 9 + sin(5 * w * t) / 25) * soft(t, len * 0.8, 0.004, 0.02)) },
  bass: (m, len) => { const w = TAU * hz(m); return make(len + 0.2, (t) => (sin(w * t) + 0.35 * sin(2 * w * t) * exp(-t * 5) + 0.12 * sin(3 * w * t) * exp(-t * 10)) * exp(-t * 1.6) * soft(t, len * 0.9, 0.008, 0.06)) },
  kick: () => { let p = 0; return make(0.35, (t) => { p += (TAU * (48 + 70 * exp(-t * 32))) / SR; return sin(p) * exp(-t * 11) * min(1, t / 0.002) }) },
  snare: () => { let l = 0, h = 0; return make(0.25, (t) => { const n = noise(); l += 0.35 * (n - l); h += 0.06 * (l - h); return ((l - h) * 0.9 * exp(-t * 20) + 0.4 * sin(TAU * 185 * t) * exp(-t * 28)) * min(1, t / 0.002) }) },
  rim: () => make(0.08, (t) => (sin(TAU * 820 * t) + 0.5 * sin(TAU * 1370 * t)) * exp(-t * 70) * min(1, t / 0.001)),
  hat: () => { let l = 0; return make(0.09, (t) => { const n = noise(); l += 0.5 * (n - l); return (n - l) * exp(-t * 60) * min(1, t / 0.002) }) },
  shaker: () => { let l = 0; return make(0.12, (t) => { const n = noise(); l += 0.4 * (n - l); return (n - l) * min(1, t / 0.025) * exp(-max(0, t - 0.025) * 45) }) },
  brush: () => { let l = 0, h = 0; return make(0.35, (t) => { const n = noise(); l += 0.3 * (n - l); h += 0.08 * (l - h); return (l - h) * min(1, t / 0.05) * exp(-max(0, t - 0.05) * 12) }) },
  crunch: () => { let v = 0; return make(0.12, (t, i) => { if (i % 5 === 0) v = noise(); return v * exp(-t * 32) }) },
}
const LEVEL = { marimba: 0.44, vibes: 0.27, musicbox: 0.31, whistle: 0.17, pluck: 0.95, pulse: 0.24, brass: 0.17, reed: 0.15, strings: 0.24 }
const MIX = { bass: 0.62, chipbass: 0.5 }

// Sixteen little steps a bar (twelve in the waltz). Louder in capitals.
const DRUMS = {
  shaker: { shaker: ['s.S.s.S.s.S.s.S.', 0.13], kick: ['K.......k.......', 0.3], rim: ['....r.......r...', 0.08] },
  lofi: { kick: ['K......k..K.....', 0.5], snare: ['....S.......S...', 0.3], hat: ['h.H.h.H.h.H.h.Hh', 0.09] },
  bossa: { kick: ['K.....k.K.....k.', 0.3], rim: ['r..r..r...r..r..', 0.1], shaker: ['S.s.S.s.S.s.S.s.', 0.12] },
  chip: { kick: ['K.......K.k.....', 0.4], crunch: ['....C.......C...', 0.11], hat: ['..h...h...h...h.', 0.08] },
  hero: { kick: ['K...K...K...K...', 0.4], snare: ['....S.......S..s', 0.3], hat: ['h.H.h.H.h.H.h.H.', 0.08], crunch: ['............c.c.', 0.05] },
  break: { kick: ['K..k......K.....', 0.5], snare: ['....S..s....S...', 0.32], hat: ['H.h.H.hhH.h.H.h.', 0.08], shaker: ['..s...s...s...s.', 0.08] },
  brush: { brush: ['....b...b...', 0.16], kick: ['K...........', 0.25] },
}

// ---------- Playing ----------
const name = process.argv[2], song = SONGS[name], folder = process.argv[3]
if (!song) throw Error('songs: ' + Object.keys(SONGS).join(', '))
const beat = 60 / song.bpm
const parts = { A: read(song, 'A'), B: read(song, 'B') }
if (song.C) parts.C = read(song, 'C')
const form = [...song.form].map((p) => (p === 'i' ? { part: parts.A, beats: song.beats * (song.intro ?? 4), intro: true } : { part: parts[p], beats: parts[p].beats, p }))
const total = form.reduce((a, f) => a + f.beats, 0)
const N = floor((total * beat + 6) * SR)
const dry = [new Float32Array(N), new Float32Array(N)], wet = [new Float32Array(N), new Float32Array(N)]
// Swing: the off-beat arrives a little late
const when = (b) => { const whole = floor(b + 1e-6), f = b - whole, s = song.swing ?? 0.5; return 0.3 + (whole + (f < 0.5 ? f * 2 * s : s + (f - 0.5) * 2 * (1 - s))) * beat }
const energy = {}
let role = ''
function put(inst, m, at, len, level, pan = 0, room = 0.2, extra) {
  const v = level * (MIX[inst] ?? 1) * (song.exact ? 1 : 0.88 + rnd() * 0.2)
  const start = floor((when(at) + (song.exact ? 0 : rnd() * 0.012)) * SR)
  const s = I[inst](m, len * beat, extra), l = v * Math.cos((pan + 1) * PI / 4) * 1.414, r = v * sin((pan + 1) * PI / 4) * 1.414
  for (let i = 0; i < s.length && start + i < N; i++) {
    const j = start + i
    energy[role] = (energy[role] ?? 0) + (s[i] * v) ** 2
    dry[0][j] += s[i] * l; dry[1][j] += s[i] * r; wet[0][j] += s[i] * l * room; wet[1][j] += s[i] * r * room
  }
}
let opening = false // the first bars keep to the middle
const COMP = {
  guitar: (b, c, on) => { for (const [t, l] of [[0, 0.9], [1.5, 0.4], [2, 0.9], [3.5, 0.4]]) c(t).notes.forEach((m, i) => put('pluck', m, on + t + i * 0.025, l, t % 1 ? 0.2 : 0.29, -0.3, 0.15)) },
  rhodes: (b, c, on) => { for (const [t, l] of b % 2 ? [[0, 1.4], [2.5, 1.3]] : [[0, 2.3], [2.5, 0.4], [3, 0.9]]) c(t).notes.forEach((m, i) => put('rhodes', m, on + t + i * 0.015, l, 0.11, -0.2 + i * 0.12, 0.25)) },
  stabs: (b, c, on) => { for (const [t, l] of b % 2 ? [[0.5, 0.25], [1.5, 0.25], [2.5, 0.5]] : [[0, 0.3], [1, 0.25], [1.5, 0.25], [3, 0.3]]) c(t).notes.forEach((m, i) => put('rhodes', m, on + t, l, 0.115, 0.25 - i * 0.1, 0.12)) },
  arp: (b, c, on) => { for (let k = 0; k < 8; k++) { const n = c(k / 2).notes, m = [...n, n[0] + 12]; put('pulse', m[[0, 1, 2, 3, 2, 1, 2, 1][k] % m.length] + 12, on + k / 2, 0.4, 0.075, (k % 2 ? 0.45 : -0.45) * (opening ? 0.3 : 1), 0.35, 0.5) } },
  hero: (b, c, on) => {
    for (let k = 0; k < 8; k++) { const n = c(k / 2).notes; put('musicbox', n[[0, 1, 2, 1, 0, 2, 1, 2][k] % n.length], on + k / 2, 0.4, 0.09, k % 2 ? 0.3 : -0.3, 0.3) }
    c(0).notes.forEach((m, i) => put('strings', m, on, 3.9, 0.06, -0.4 + i * 0.4, 0.4))
  },
  clav: (b, c, on) => { for (const [t, l] of b % 2 ? [[0.5, 0.2], [1.25, 0.2], [2.5, 0.2], [3.25, 0.2]] : [[0.5, 0.2], [1.75, 0.2], [2.5, 0.2], [3.75, 0.2]]) c(t).notes.forEach((m, i) => put('rhodes', m, on + t, l, 0.15, 0.3 - i * 0.05, 0.12)) },
  waltz: (b, c, on) => { for (const t of [1, 2]) c(t).notes.forEach((m, i) => put('rhodes', m, on + t, 0.8, 0.095, -0.25 + i * 0.12, 0.3)) },
}
const BASS = {
  walk: (c, on) => { const a = c(0), z = c(2); put('bass', a.bass, on, 1.4, 0.36, 0, 0.03); put('bass', z === a ? a.bass + (a.bass > 43 ? -5 : 7) : z.bass, on + 2, 1.2, 0.32, 0, 0.03) },
  lazy: (c, on) => { const a = c(0), z = c(2.5); put('bass', a.bass, on, 2.2, 0.4, 0, 0.03); put('bass', z.bass, on + 2.5, 1.2, 0.34, 0, 0.03) },
  bossa: (c, on) => { for (const [t, l, up] of [[0, 1.3, 0], [1.5, 0.4, 1], [2, 1.3, 1], [3.5, 0.4, 0]]) { const n = c(t); put('bass', n.bass + (up && n === c(0) ? (n.bass > 43 ? -5 : 7) : 0), on + t, l, 0.34, 0, 0.03) } },
  chip: (c, on) => { for (let k = 0; k < 4; k++) put('chipbass', c(k).bass + (k === 3 ? 12 : 0), on + k, k === 2 ? 0.45 : 0.85, 0.27, 0, 0.02) },
  drive: (c, on) => { for (let k = 0; k < 8; k++) put('chipbass', c(k / 2).bass + (k % 2 ? 12 : 0), on + k / 2, 0.42, k % 2 ? 0.2 : 0.3, 0, 0.02) },
  funk: (c, on) => { const r = c(0).bass; for (const [t, l, up] of [[0, 0.6, 0], [0.75, 0.2, 0], [1.5, 0.4, 12], [2.25, 0.2, 10], [2.5, 0.45, 7], [3.25, 0.2, 10], [3.5, 0.4, 12]]) put('bass', r + (up === 10 && !c(0).pcs.includes((r + 10) % 12) ? 7 : up), on + t, l, 0.31, 0, 0.03) },
  waltz: (c, on) => put('bass', c(0).bass, on, 2.6, 0.36, 0, 0.04),
}
let at = 0
const count = {}
form.forEach((f, fi) => {
  const { part } = f, last = fi === form.length - 1
  for (let b = 0; b < f.beats / song.beats; b++) {
    const on = at + b * song.beats, c = (t) => part.at(b * song.beats + t)
    role = 'chords'
    opening = !!f.intro
    COMP[song.comp](b, c, on)
    role = 'bass'
    const full = !f.intro || song.intro || b >= 2 // some songs begin with only the chords
    if (full) BASS[song.bass](c, on)
    role = 'drums'
    if (full) for (const [d, [steps, level]] of Object.entries(DRUMS[song.drums])) [...steps].forEach((s, k) => {
      if (s !== '.' && !(last && b >= 6 && d !== 'kick')) put(d, 0, on + k / 4, 0.1, level * (s === s.toLowerCase() ? 0.6 : 1), { hat: 0.25, shaker: 0.3, rim: -0.3 }[d] ?? 0, d === 'kick' ? 0 : 0.12)
    })
  }
  if (!f.intro) {
    const k = (count[f.p] = (count[f.p] ?? -1) + 1), lead = song.leads[f.p][k % song.leads[f.p].length]
    for (const n of part.notes) {
      role = 'lead ' + lead
      put(lead, n.m, at + n.at, n.len, LEVEL[lead], 0.08, 0.3)
      // From the second time on, a quiet friend plays the nearest chord note below
      if (k > 0 && n.len >= 1) {
        role = 'friend'
        const pcs = part.at(n.at).pcs
        let h = n.m - 3
        while (!pcs.includes(h % 12)) h--
        put(song.comp === 'arp' || song.comp === 'hero' ? 'pulse' : 'vibes', h, at + n.at, n.len, 0.09, -0.4, 0.4)
      }
    }
  }
  at += f.beats
})
const end = chord(song.end)
put(song.bass === 'chip' ? 'chipbass' : 'bass', end.bass, at, 3, 0.34, 0, 0.05)
end.notes.forEach((m, i) => put(song.exact ? 'musicbox' : 'rhodes', m, at + i * 0.12, 3, 0.12, -0.2 + i * 0.12, 0.4))
put('musicbox', end.notes.at(-1) + 12, at + 0.8, 2, 0.1, 0.2, 0.5)

// ---------- The room and the old tape ----------
function reverb(x, spread) {
  const o = new Float32Array(N)
  for (const d0 of [1557, 1617, 1491, 1422, 1277, 1356]) {
    const d = d0 + spread, b = new Float32Array(d); let i = 0, lp = 0
    for (let n = 0; n < N; n++) { const y = b[i]; lp += 0.55 * (y - lp); b[i] = x[n] + lp * 0.8; o[n] += y / 6; if (++i === d) i = 0 }
  }
  for (const d of [556 + spread, 441 + spread, 341 + spread]) {
    const b = new Float32Array(d); let i = 0
    for (let n = 0; n < N; n++) { const y = b[i], v = o[n] + y * 0.5; b[i] = v; o[n] = y - v * 0.5; if (++i === d) i = 0 }
  }
  return o
}
const out = [0, 1].map((ch) => {
  const r = reverb(wet[ch], ch * 23), x = dry[ch], y = new Float32Array(N)
  for (let n = 0; n < N; n++) x[n] += r[n] * 0.9
  const a = 1 - exp((-TAU * song.cut) / SR), h = 1 - exp((-TAU * 38) / SR)
  let l1 = 0, l2 = 0, lo = 0
  for (let n = 0; n < N; n++) {
    const p = n - 60 - song.wobble * (9 * sin((TAU * 0.55 * n) / SR) + 2 * sin((TAU * 3.1 * n) / SR)), i = floor(p), f = p - i
    const s = i < 0 ? 0 : x[i] * (1 - f) + (x[i + 1] ?? 0) * f
    l1 += a * (s - l1); l2 += a * (l1 - l2); lo += h * (l2 - lo)
    y[n] = l2 - lo
  }
  return y
})
let sum = 0
for (const c of out) for (const v of c) sum += v * v
const g = 10 ** (-18 / 20) / Math.sqrt(sum / (2 * N))
let peak = 0
const dust = new Float32Array(N)
if (song.crackle) { let l = 0; for (let n = 0; n < N; n++) { l += 0.25 * (noise() - l); dust[n] = l * 0.004 * song.crackle; if (rnd() < 7 / SR) { const s = noise() * 0.03 * song.crackle; for (let k = 0; k < 30 && n + k < N; k++) dust[n + k] += s * exp(-k / 6) } } }
for (const c of out) for (let n = 0; n < N; n++) {
  const v = (Math.tanh((c[n] * g + dust[n]) * 1.1) / 1.1) * min(1, n / 2000, (N - n) / (SR * 1.5))
  peak = max(peak, abs((c[n] = v)))
}
const wav = Buffer.alloc(44 + N * 4)
wav.write('RIFF', 0); wav.writeUInt32LE(36 + N * 4, 4); wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(2, 22)
wav.writeUInt32LE(SR, 24); wav.writeUInt32LE(SR * 4, 28); wav.writeUInt16LE(4, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36); wav.writeUInt32LE(N * 4, 40)
for (let n = 0; n < N; n++) for (const ch of [0, 1]) wav.writeInt16LE(round(max(-1, min(1, out[ch][n])) * 32700), 44 + n * 4 + ch * 2)
mkdirSync(folder, { recursive: true }); writeFileSync(`${folder}/${name}.wav`, wav)

// ---------- A check, since code can't hear ----------
const bands = [[40, 120], [120, 300], [300, 800], [800, 2000], [2000, 5000], [5000, 12000]].map(([lo, hi]) => {
  let e = 0; const a = 1 - exp((-TAU * hi) / SR), b = 1 - exp((-TAU * lo) / SR); let x = 0, y = 0
  for (let n = 0; n < N; n += 1) { x += a * (out[0][n] - x); y += b * (x - y); e += (x - y) ** 2 }
  return round(10 * Math.log10(e / N))
})
const loud = []; for (let s = 0; s + 10 < N / SR; s += 10) { let e = 0; for (let n = s * SR; n < (s + 10) * SR; n++) e += out[0][n] ** 2; loud.push(round(10 * Math.log10(e / (10 * SR)))) }
const tune = ['pluck', 'whistle', 'pulse', 'vibes', 'rhodes', 'bass'].map((k) => { // cents away from the right note
  const m = k === 'bass' ? 45 : 69, s = I[k](m, 1), T = SR / hz(m); let best = -1e9, bl = 0
  const ac = (L) => { let e = 0; for (let i = 6000; i < 26000; i++) e += s[i] * s[i + L]; return e }
  const c = round(T * 20); for (let L = c - 40; L <= c + 40; L++) { const v = ac(L); if (v > best) { best = v; bl = L } }
  const [p, q, r] = [ac(bl - 1), best, ac(bl + 1)]
  return k + ' ' + (1200 * Math.log2((T * 20) / (bl + (p - r) / (2 * (p - 2 * q + r))))).toFixed(1)
})
console.log(Object.entries(energy).map(([k, v]) => `${k} ${(10 * Math.log10(v / N)).toFixed(1)}`).join(', '))
console.log(name, (N / SR).toFixed(0) + 's', 'peak', peak.toFixed(2), 'bands', bands.join(' '), 'every 10s', loud.join(' '), '| cents', tune.join(', '))
