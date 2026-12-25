import { songs } from './content.js'
import { nextSong, toggleRadio, useRadio } from './radio.js'

// Shown only while the radio is on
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
