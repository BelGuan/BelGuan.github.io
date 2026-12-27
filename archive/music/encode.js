// Run in the browser while files.cjs is running:
//   (await import('/archive/music/encode.js')).encode('frog-weather')
export async function encode(name) {
  const wav = await (await fetch(`http://127.0.0.1:5199/${name}.wav`)).arrayBuffer()
  const pcm = new Int16Array(wav, 44), frames = pcm.length / 2, parts = []
  let error
  const config = { codec: 'mp4a.40.2', sampleRate: 44100, numberOfChannels: 2, bitrate: 128000, aac: { format: 'adts' } }
  if (!(await AudioEncoder.isConfigSupported(config)).supported) return 'aac not supported'
  const enc = new AudioEncoder({ output: (c) => { const b = new Uint8Array(c.byteLength); c.copyTo(b); parts.push(b) }, error: (e) => (error = e) })
  enc.configure(config)
  for (let i = 0; i < frames; i += 4096) {
    const data = pcm.slice(i * 2, (i + 4096) * 2)
    enc.encode(new AudioData({ format: 's16', sampleRate: 44100, numberOfChannels: 2, numberOfFrames: data.length / 2, timestamp: (i / 44100) * 1e6, data }))
  }
  await enc.flush()
  if (error) throw error
  const blob = new Blob(parts, { type: 'audio/aac' })
  await fetch(`http://127.0.0.1:5199/${name}.aac`, { method: 'POST', body: blob })
  return { name, kb: Math.round(blob.size / 1024), start: [...parts[0].slice(0, 2)] }
}
