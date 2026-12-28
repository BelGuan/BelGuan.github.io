// node receive.cjs <folder>: saves the pictures that /art-styles/ps1.html sends, then stops
const http = require('http'), fs = require('fs'), path = require('path')
const out = process.argv[2]
fs.mkdirSync(out, { recursive: true })
http.createServer((q, r) => {
  r.setHeader('Access-Control-Allow-Origin', 'http://localhost:5180')
  r.setHeader('Access-Control-Allow-Headers', '*')
  r.setHeader('Access-Control-Allow-Private-Network', 'true')
  if (q.method !== 'POST') return r.end()
  const name = q.url.slice(1)
  if (!/^([a-z-]+-(day|night)\.png|scene\.json)$/.test(name)) return (r.statusCode = 400), r.end()
  const c = []
  q.on('data', (d) => c.push(d))
  q.on('end', () => {
    fs.writeFileSync(path.join(out, name), Buffer.concat(c))
    r.end('ok')
    if (name === 'scene.json') setTimeout(() => process.exit(), 300)
  })
}).listen(5199, '127.0.0.1')
setTimeout(() => process.exit(1), 100000)
