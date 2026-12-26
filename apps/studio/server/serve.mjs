// Serve only UI assets on loopback. Preview never imports the disk or agent services.
import http from 'node:http'
import { readFile } from 'node:fs/promises'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const root = fileURLToPath(new URL('../', import.meta.url))
const preview = process.argv.includes('--showcase')
const testing = process.argv.includes('--test')
const enabled = !preview && process.argv.includes('--codex')
const port = Number(process.env.AIRMOSAIC_STUDIO_PORT ?? (preview ? 4889 : 4888))
if (!Number.isInteger(port) || port < 0 || port > 65535) throw Error('Invalid port')
const html = await readFile(path.join(root, 'index.html'), 'utf8')
const assets = new Set([...html.matchAll(/(?:href|src)="(web\/[\w-]+\.(?:js|css))/g)].map((m) => m[1]))
const entry = preview ? html : html.replace('<!-- local-bridge -->', '<script src="web/local.js"></script>')
if (!preview) assets.add('web/local.js')
try {
  await readFile(path.join(root, 'web/plot-vendor.js'))
} catch {
  throw Error('Build Studio first. Run npm ci --ignore-scripts and npm run build in apps/studio.')
}
const disk = preview ? null : (await import('./disk.mjs')).disk
const connections = preview ? null : (await import('./connections.mjs')).handleConnections
const csp =
  "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; form-action 'none'; object-src 'none'; base-uri 'none'"
const server = http.createServer(async (req, res) => {
  let name
  try {
    name = new URL(req.url, 'http://localhost').pathname.slice(1) || 'index.html'
  } catch {
    res.writeHead(400).end()
    return
  }
  if (
    !['127.0.0.1:' + server.address().port, 'localhost:' + server.address().port].includes(req.headers.host)
  ) {
    res.writeHead(403).end()
    return
  }
  if (disk && name.startsWith('disk/')) return disk(req, res, name)
  if (connections && name.startsWith('agent/')) return connections(req, res, name, enabled)
  if (name === 'favicon.ico') {
    res.writeHead(204).end()
    return
  }
  if (!['GET', 'HEAD'].includes(req.method) || (name !== 'index.html' && !assets.has(name))) {
    res.writeHead(404).end()
    return
  }
  try {
    const body = name === 'index.html' ? entry : await readFile(path.join(root, name))
    const type = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' }[path.extname(name)]
    res.writeHead(200, {
      'Content-Security-Policy': csp,
      'Content-Type': type + '; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    })
    res.end(body)
  } catch {
    res.writeHead(404).end()
  }
})
server.on('error', (err) => {
  console.error(
    err.code === 'EADDRINUSE'
      ? 'Port ' + port + ' is in use. Set AIRMOSAIC_STUDIO_PORT to a free port.'
      : err.message,
  )
  process.exitCode = 1
})
server.listen(port, '127.0.0.1', () => {
  const url = 'http://127.0.0.1:' + server.address().port + '/'
  console.log(url)
  if (!testing && process.argv.includes('--open') && process.platform === 'win32') {
    const tab = process.argv.includes('--gdp') ? '#gdp/goals' : '#air/goals'
    spawn('explorer.exe', [url + tab], { windowsHide: true, stdio: 'ignore' })
  }
})
