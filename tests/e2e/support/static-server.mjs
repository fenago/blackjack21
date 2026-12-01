#!/usr/bin/env node
// Tiny static file server with SPA fallback for Playwright runs (owned by Vera, qa-verification).
// Use when `vite preview` is busy/locked. No dependencies.
//   node tests/e2e/support/static-server.mjs --dir dist --port 4317
import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { extname, join, normalize, resolve } from 'node:path'

const args = process.argv.slice(2)
const arg = (name, def) => {
  const i = args.indexOf(`--${name}`)
  return i >= 0 && args[i + 1] ? args[i + 1] : def
}
const root = resolve(arg('dir', 'dist'))
const port = Number(arg('port', '4317'))

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
}

async function fileFor(urlPath) {
  const clean = normalize(decodeURIComponent(urlPath.split('?')[0])).replace(/^(\.\.[/\\])+/, '')
  const p = join(root, clean)
  if (!p.startsWith(root)) return null
  try {
    const s = await stat(p)
    if (s.isFile()) return p
    if (s.isDirectory()) {
      const idx = join(p, 'index.html')
      if ((await stat(idx)).isFile()) return idx
    }
  } catch {
    /* fall through */
  }
  return null
}

createServer(async (req, res) => {
  let p = await fileFor(req.url ?? '/')
  // SPA fallback: any extension-less path renders index.html (mirrors Netlify `/* /index.html 200`).
  if (!p && !extname((req.url ?? '/').split('?')[0])) p = join(root, 'index.html')
  if (!p) {
    res.writeHead(404, { 'content-type': 'text/plain' })
    res.end('Not found')
    return
  }
  try {
    const body = await readFile(p)
    res.writeHead(200, { 'content-type': TYPES[extname(p)] ?? 'application/octet-stream', 'cache-control': 'no-store' })
    res.end(body)
  } catch {
    res.writeHead(500)
    res.end('Read error')
  }
}).listen(port, '127.0.0.1', () => {
  console.log(`static-server: serving ${root} on http://localhost:${port}`)
})
