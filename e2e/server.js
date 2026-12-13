// Serves the production build in build/ for the browser tests.
const http = require('http')
const fs = require('fs')
const path = require('path')

const root = path.resolve(__dirname, '..', 'build')
const port = Number(process.argv[2]) || 4173

if (!fs.existsSync(path.join(root, 'index.html'))) {
  console.error('No build/index.html: run `npm run build` first.')
  process.exit(1)
}

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.woff2': 'font/woff2',
}

http
  .createServer((request, response) => {
    const { pathname } = new URL(request.url, 'http://localhost')
    let file = path.join(root, decodeURIComponent(pathname))
    if (!file.startsWith(root)) {
      response.writeHead(403).end()
      return
    }
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      file = path.join(root, 'index.html')
    }
    response.writeHead(200, {
      'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream',
    })
    fs.createReadStream(file).pipe(response)
  })
  .listen(port, () => console.log(`Serving build/ on port ${port}`))
