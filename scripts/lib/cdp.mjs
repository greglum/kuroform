import { execFileSync, spawn } from 'node:child_process'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { createServer } from 'node:http'
import { homedir } from 'node:os'
import { extname, join, resolve } from 'node:path'

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
}

export function findChromeBinary() {
  if (process.env.CHROME_PATH && existsSync(process.env.CHROME_PATH)) {
    return process.env.CHROME_PATH
  }
  const cacheRoots = [
    join(homedir(), 'Library', 'Caches', 'ms-playwright'),
    join(homedir(), '.cache', 'ms-playwright'),
  ]
  const archSubpaths = [
    'chrome-headless-shell-mac-arm64/chrome-headless-shell',
    'chrome-headless-shell-mac-x64/chrome-headless-shell',
    'chrome-headless-shell-linux64/chrome-headless-shell',
    'chrome-headless-shell-linux/chrome-headless-shell',
  ]
  for (const root of cacheRoots) {
    if (!existsSync(root)) continue
    const dirs = readdirSync(root)
      .filter((d) => d.startsWith('chromium_headless_shell-'))
      .sort((a, b) => b.localeCompare(a, undefined, { numeric: true }))
    for (const dir of dirs) {
      for (const sub of archSubpaths) {
        const candidate = join(root, dir, sub)
        if (existsSync(candidate)) return candidate
      }
    }
  }
  for (const bin of ['chromium', 'chromium-browser']) {
    try {
      const found = execFileSync('which', [bin], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
      if (found && existsSync(found)) return found
    } catch {
      // Binary not present on PATH.
    }
  }
  return null
}

function collectStaticFiles(rootDir, allowDirs) {
  const files = new Map()
  const walk = (absDir, relPrefix) => {
    let entries
    try {
      entries = readdirSync(absDir, { withFileTypes: true })
    } catch (err) {
      if (err && err.code === 'ENOENT') return
      throw err
    }
    for (const entry of entries) {
      const abs = join(absDir, entry.name)
      const rel = `${relPrefix}/${entry.name}`
      if (entry.isDirectory()) {
        walk(abs, rel)
      } else if (entry.isFile()) {
        files.set(rel, {
          contentType: MIME[extname(entry.name)] || 'application/octet-stream',
          body: readFileSync(abs),
        })
      }
    }
  }
  for (const dir of allowDirs) {
    walk(resolve(rootDir, dir), `/${dir}`)
  }
  return files
}

export function startStaticServer(rootDir) {
  const staticFiles = collectStaticFiles(rootDir, ['specimen', 'web', 'font', 'tokens/dist'])
  return new Promise((resolveServer, reject) => {
    const server = createServer((req, res) => {
      const reqPath = (req.url || '/').split('?')[0]
      const key = reqPath === '/' ? '/specimen/index.html' : reqPath
      const asset = staticFiles.get(key)
      if (!asset) {
        res.writeHead(404).end('Not found')
        return
      }
      res.writeHead(200, { 'content-type': asset.contentType })
      res.end(asset.body)
    })
    server.on('error', reject)
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address()
      resolveServer({ server, baseUrl: `http://127.0.0.1:${addr.port}` })
    })
  })
}

async function waitForCdp(stderrChunks, child) {
  const deadline = Date.now() + 8000
  while (Date.now() < deadline) {
    if (child.exitCode !== null) {
      throw new Error(`Chromium exited early (${child.exitCode}): ${stderrChunks.join('')}`)
    }
    const match = stderrChunks.join('').match(/DevTools listening on (ws:\/\/[^\s]+)/)
    if (match) return match[1]
    await new Promise((r) => setTimeout(r, 50))
  }
  throw new Error(`Timed out waiting for Chromium DevTools URL. stderr: ${stderrChunks.join('')}`)
}

export class CdpClient {
  constructor(ws) {
    this.ws = ws
    this.nextId = 1
    this.pending = new Map()
    this.events = []
    ws.addEventListener('message', (evt) => {
      const msg = JSON.parse(String(evt.data))
      if (msg.id !== undefined) {
        const entry = this.pending.get(msg.id)
        if (entry) {
          this.pending.delete(msg.id)
          if (msg.error) entry.reject(new Error(msg.error.message))
          else entry.resolve(msg.result)
        }
      } else {
        this.events.push(msg)
      }
    })
  }

  send(method, params = {}) {
    const id = this.nextId++
    return new Promise((resolveSend, reject) => {
      this.pending.set(id, { resolve: resolveSend, reject })
      this.ws.send(JSON.stringify({ id, method, params }))
    })
  }

  async evalExpr(expression) {
    const res = await this.send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
    })
    if (res.exceptionDetails) {
      throw new Error(`Browser eval error: ${JSON.stringify(res.exceptionDetails)}`)
    }
    return res.result?.value
  }
}

export async function launchPageCdp(chromeBinary, userDataDir) {
  const stderrChunks = []
  const child = spawn(
    chromeBinary,
    [
      '--headless=new',
      '--no-sandbox',
      '--disable-gpu',
      '--no-first-run',
      '--remote-debugging-port=0',
      `--user-data-dir=${userDataDir}`,
      'about:blank',
    ],
    { stdio: ['ignore', 'ignore', 'pipe'] },
  )
  child.stderr.on('data', (d) => stderrChunks.push(d.toString()))
  const browserWsUrl = await waitForCdp(stderrChunks, child)
  const listUrl = browserWsUrl.replace('ws://', 'http://').replace(/\/devtools\/browser\/.*/, '/json/list')
  const targets = await (await fetch(listUrl)).json()
  const pageTarget = targets.find((t) => t.type === 'page') ?? targets[0]
  if (!pageTarget?.webSocketDebuggerUrl) {
    throw new Error('No page CDP target found')
  }
  const ws = new WebSocket(pageTarget.webSocketDebuggerUrl)
  await new Promise((res, rej) => {
    ws.addEventListener('open', res, { once: true })
    ws.addEventListener('error', rej, { once: true })
  })
  return { child, ws, cdp: new CdpClient(ws) }
}
