import { useSyncExternalStore } from 'react'
import { songs } from './content.js'
import { isMuted } from './sound.js'

// The cassette radio. One player for the whole site, so the music carries on
// when you go into the computer. Songs only download once it is switched on.
const VOLUME = 0.3
const FADE_MS = 900

const audio = new Audio()
audio.preload = 'none'
let state = { on: false, song: 0 }
const listeners = new Set()
let fading

function update(change) {
  state = { ...state, ...change }
  listeners.forEach((tell) => tell())
}

function fadeTo(volume, then) {
  clearInterval(fading)
  const from = audio.volume
  const began = performance.now()
  fading = setInterval(() => {
    const t = Math.min(1, (performance.now() - began) / FADE_MS)
    audio.volume = from + (volume - from) * t
    if (t < 1) return
    clearInterval(fading)
    then?.()
  }, 30)
}

function start(song) {
  if (state.song !== song || !audio.src) {
    audio.src = songs[song].file
    audio.volume = 0
  }
  audio.muted = isMuted()
  update({ on: true, song })
  audio.play().then(
    () => state.on && fadeTo(VOLUME),
    (error) => error.name !== 'AbortError' && update({ on: false }),
  )
}

export function toggleRadio() {
  if (!state.on) return start(state.song)
  update({ on: false })
  fadeTo(0, () => audio.pause())
}

export const nextSong = () => start((state.song + 1) % songs.length)
export const muteRadio = (muted) => (audio.muted = muted)
audio.addEventListener('ended', nextSong)

const subscribe = (tell) => {
  listeners.add(tell)
  return () => listeners.delete(tell)
}
export const useRadio = () => useSyncExternalStore(subscribe, () => state)
