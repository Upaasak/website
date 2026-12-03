// Serves the built _site/ at http://localhost:5500 (a port Sanity allows).
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {gzipSync} from 'node:zlib'
import {dirname, extname, join, normalize, sep} from 'node:path'
import {fileURLToPath} from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '_site')
const TYPES = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.pdf': 'application/pdf'}
const port = Number(process.env.PORT || 5500)

createServer(async (req, res) => {
  try {
    let path = decodeURIComponent(new URL(req.url, 'http://x').pathname)
    if (path.endsWith('/')) path += 'index.html'
    else if (!extname(path)) path += '.html'
    const file = normalize(join(ROOT, path))
    if (!file.startsWith(ROOT + sep)) throw new Error('outside root')
    let body = await readFile(file)
    // Netlify's "pretty URLs" rewrites relative page links inside every .html file it serves; do the same.
    if (extname(file) === '.html') {
      body = Buffer.from(body.toString().replace(/href=(["'])(?![a-z]+:|\/|#)([^"'{}]+?)\.html\1/gi, (m, q, name) =>
        `href=${q}${new URL(name === 'index' ? './' : name, 'http://x' + path).pathname}${q}`))
    }
    const type = TYPES[extname(file)] || 'application/octet-stream'
    const zip = /text|json|javascript|xml/.test(type) && /gzip/.test(req.headers['accept-encoding'] || '')
    res.writeHead(200, {'content-type': type, ...(zip && {'content-encoding': 'gzip'})}).end(zip ? gzipSync(body) : body)
  } catch {
    res.writeHead(404, {'content-type': TYPES['.html']}).end(await readFile(join(ROOT, '404.html')).catch(() => 'not found'))
  }
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}/`))
