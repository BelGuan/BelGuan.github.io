// node files.cjs <folder> <how many>: hands the .wav songs to the browser and saves the small .aac ones it sends back
const http = require('http'), fs = require('fs'), path = require('path')
const dir = process.argv[2]
let left = +process.argv[3] || 5 // how many songs to wait for
http.createServer((q, r) => {
  r.setHeader('Access-Control-Allow-Origin', 'http://localhost:5180')
  r.setHeader('Access-Control-Allow-Headers', '*')
  r.setHeader('Access-Control-Allow-Private-Network', 'true')
  const name = q.url.slice(1)
  if (q.method === 'OPTIONS') return r.end()
  if (q.method === 'GET' && /^[a-z-]+\.wav$/.test(name)) return fs.createReadStream(path.join(dir, name)).on('error', () => r.end()).pipe(r)
  if (q.method !== 'POST' || !/^[a-z-]+\.aac$/.test(name)) return (r.statusCode = 400), r.end()
  const c = []
  q.on('data', (d) => c.push(d))
  q.on('end', () => { fs.writeFileSync(path.join(dir, name), Buffer.concat(c)); r.end('ok'); if (!--left) setTimeout(() => process.exit(), 300) })
}).listen(5199, '127.0.0.1')
setTimeout(() => process.exit(1), 300000)
