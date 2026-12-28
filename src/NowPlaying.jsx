import { songs } from './content.js'
import { nextSong, toggleRadio, useRadio } from './radio.js'

// Inside the computer. Shown only while the radio is on.
export default function NowPlaying() {
  const { on, song } = useRadio()
  if (!on) return null
  return (
    <div className="now-playing" role="group" aria-label="Radio">
      <span aria-live="polite">♪ {songs[song].title}</span>
      <button onClick={nextSong}>Next</button>
      <button onClick={toggleRadio}>Stop</button>
    </div>
  )
}

const BARS = [0.7, 0.45, 0.9, 0.55, 0.8, 0.4, 0.65, 0.85, 0.5]

// In the room: small words in the corner, like the ones across from it, with
// bars that bounce along
export function RadioDisplay() {
  const { on, song } = useRadio()
  if (!on) return null
  return (
    <div className="mini-player" role="group" aria-label="Radio">
      <span className="bars" aria-hidden="true">
        {BARS.map((seconds, i) => <i key={i} style={{ animationDuration: `${seconds}s` }} />)}
      </span>
      <span className="song" aria-live="polite">{songs[song].title}</span>
      <button onClick={nextSong}>next</button>
      <button onClick={toggleRadio}>stop</button>
    </div>
  )
}
