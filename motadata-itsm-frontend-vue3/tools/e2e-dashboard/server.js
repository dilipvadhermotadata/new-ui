/**
 * E2E Dashboard — Phase 1 MVP (local, single-user)
 *
 * A zero-dependency web control panel that orchestrates Playwright for the
 * registered repo(s). Lets you:
 *   1. Pick a registered repo (repos.json — one today, dropdown-ready).
 *   2. Enter a target server URL + username + password (writes .env.e2e).
 *   3. Verify login against that server (runs the auth-setup project).
 *   4. Browse the repo's E2E tests grouped module → file.
 *   5. Run selected files (headed window optional) and watch logs stream live.
 *   6. Open the Playwright HTML report.
 *
 * SECURITY (Phase 1 assumptions — DO NOT host this as-is):
 *   - Binds to 127.0.0.1 only. Single trusted local user.
 *   - Writes the target password to the repo's gitignored .env.e2e (same as
 *     scripts/e2e-setup.sh). Acceptable locally; the hosted phase MUST switch
 *     to in-memory env injection + auth + HTTPS + per-run sandboxing.
 *   - Only runs repos listed in repos.json — never an arbitrary path.
 *
 * Run:  node tools/e2e-dashboard/server.js   (or: npm run e2e:dashboard)
 */
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { spawn, spawnSync } from 'node:child_process'
import { createRequire } from 'node:module'

const HOST = '127.0.0.1'
const PORT = process.env.E2E_DASHBOARD_PORT || 4599
const ROOT = import.meta.dirname
const REPOS_FILE = path.join(ROOT, 'repos.json')
const PUBLIC_DIR = path.join(ROOT, 'public')
const CONTAINER_NAME = 'e2e-dashboard-run' // single-run MVP → fixed name for `docker kill`
const CDP_PORT = 9333 // live-view: fixed remote-debugging port (single run at a time)
const LIVE_CONFIG = '.e2e-dash-live.config.mjs' // temp Playwright config for live runs

const delay = (ms) => new Promise((r) => setTimeout(r, ms))

/**
 * Kill any process squatting on the live-view CDP port. A crashed/killed live
 * run can leave a headless Chromium holding the fixed debug port; the next live
 * run's browser then can't bind it and we'd attach to the STALE browser (the
 * "frozen on login" bug). Best-effort, Linux (pkill).
 */
function killLivePort() {
  try { spawnSync('pkill', ['-9', '-f', 'remote-debugging-port=' + CDP_PORT]) } catch {}
}

/** Resolve the browser-level CDP WebSocket URL once Chromium's debug port is up. */
function getBrowserWsUrl() {
  return new Promise((resolve) => {
    const req = http.get(
      { host: '127.0.0.1', port: CDP_PORT, path: '/json/version', timeout: 800 },
      (res) => {
        let d = ''
        res.on('data', (c) => (d += c))
        res.on('end', () => { try { resolve(JSON.parse(d).webSocketDebuggerUrl) } catch { resolve(null) } })
      }
    )
    req.on('error', () => resolve(null))
    req.on('timeout', () => { req.destroy(); resolve(null) })
  })
}

// Single run at a time (MVP). The run's lifecycle is DECOUPLED from any SSE
// connection: starting is a POST, streaming is a separate GET that re-attaches
// and replays the buffer. So a dropped/reconnected EventSource never restarts
// or collides with the run (the 409/"disconnected" race this fixes).
//   run = { id, child, dockerName, lines:[], lineBuf, done, ok, stopped, clients:Set }
let run = null

function broadcast(event, data) {
  if (!run) return
  for (const c of run.clients) sseSend(c, event, data)
}
function pushLine(text) {
  run.lines.push(text)
  broadcast('log', text)
}

// ─── helpers ────────────────────────────────────────────────────────────────

function loadRepos() {
  const raw = JSON.parse(fs.readFileSync(REPOS_FILE, 'utf8'))
  return raw.repos || []
}

function findRepo(id) {
  return loadRepos().find((r) => r.id === id)
}

function writeRepos(repos) {
  fs.writeFileSync(REPOS_FILE, JSON.stringify({ repos }, null, 2) + '\n')
}

function slugify(s) {
  return String(s)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/**
 * Is a path a runnable Playwright repo? Checks dir + config + installed runner,
 * so the UI can flag "npm install needed" before a confusing run failure.
 */
function validateRepoPath(p) {
  const reasons = []
  if (!p) return { valid: false, reasons: ['path is empty'] }
  let stat
  try {
    stat = fs.statSync(p)
  } catch {
    return { valid: false, reasons: ['path does not exist'] }
  }
  if (!stat.isDirectory()) return { valid: false, reasons: ['path is not a directory'] }
  const hasConfig = ['js', 'ts', 'mjs', 'cjs'].some((ext) =>
    fs.existsSync(path.join(p, `playwright.config.${ext}`))
  )
  if (!hasConfig) reasons.push('no playwright.config.{js,ts,mjs,cjs} found')
  const hasPlaywright = fs.existsSync(path.join(p, 'node_modules', '@playwright', 'test'))
  if (!hasPlaywright) reasons.push('@playwright/test not installed (run npm install)')
  return { valid: reasons.length === 0, reasons, hasConfig, hasPlaywright }
}

function sendJson(res, status, obj) {
  const body = JSON.stringify(obj)
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store',
  })
  res.end(body)
}

function sseInit(res) {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-store',
    Connection: 'keep-alive',
  })
  res.write('retry: 10000\n\n')
}

function sseSend(res, event, data) {
  res.write(`event: ${event}\n`)
  res.write(`data: ${JSON.stringify(data)}\n\n`)
}

/** Derive a friendly module/group name from a spec file path. */
function moduleOf(file) {
  const norm = file.replace(/\\/g, '/')
  let m = norm.match(/src\/modules\/([^/]+)\//)
  if (m) return m[1]
  m = norm.match(/(?:^|\/)e2e\/([^/]+)\//)
  if (m) return m[1]
  return 'other'
}

/**
 * Walk Playwright's --list JSON into module → file → test, with each test's
 * line number (so the UI can run a single test via `file:line`) and file paths
 * normalized RELATIVE to the repo root (so they match the `list` reporter's
 * relative output for live result mapping, and are clean CLI args).
 */
function buildTestTree(listJson, repoPath) {
  const rel = (f) => {
    if (!f) return f
    const norm = f.replace(/\\/g, '/')
    return repoPath && norm.startsWith(repoPath)
      ? norm.slice(repoPath.length).replace(/^\/+/, '')
      : norm
  }
  const files = new Map() // file -> { file, module, tests: Map(line:title -> {title,line}) }
  function walk(suite) {
    ;(suite.specs || []).forEach((spec) => {
      const file = rel(spec.file || suite.file)
      if (!file) return
      if (!files.has(file)) {
        files.set(file, { file, module: moduleOf(file), tests: new Map() })
      }
      const key = `${spec.line}:${spec.title}`
      if (!files.get(file).tests.has(key)) {
        files.get(file).tests.set(key, { title: spec.title, line: spec.line })
      }
    })
    ;(suite.suites || []).forEach(walk)
  }
  ;(listJson.suites || []).forEach(walk)

  // Group files by module.
  const groups = new Map()
  for (const f of files.values()) {
    if (!groups.has(f.module)) groups.set(f.module, [])
    const tests = [...f.tests.values()].sort((a, b) => a.line - b.line)
    groups.get(f.module).push({ file: f.file, testCount: tests.length, tests })
  }
  const modules = [...groups.entries()]
    .map(([name, fileList]) => ({
      module: name,
      files: fileList.sort((a, b) => a.file.localeCompare(b.file)),
      testCount: fileList.reduce((n, x) => n + x.testCount, 0),
    }))
    .sort((a, b) => a.module.localeCompare(b.module))

  const totalTests = modules.reduce((n, m) => n + m.testCount, 0)
  const totalFiles = files.size
  return { modules, totalTests, totalFiles }
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = ''
    req.on('data', (c) => {
      data += c
      if (data.length > 1e6) reject(new Error('body too large'))
    })
    req.on('end', () => resolve(data))
    req.on('error', reject)
  })
}

/** Spawn `npx playwright test ...` in the repo and collect stdout. */
function runPlaywright(repo, args) {
  return spawn('npx', ['playwright', 'test', ...args], {
    cwd: repo.path,
    env: { ...process.env, FORCE_COLOR: '0' },
  })
}

/** Is the Docker daemon reachable? (used to gate the Docker sandbox option) */
function checkDocker() {
  return new Promise((resolve) => {
    const c = spawn('docker', ['info'], { stdio: 'ignore' })
    c.on('error', () => resolve(false))
    c.on('close', (code) => resolve(code === 0))
  })
}

/** Official Playwright image matching the repo's installed @playwright/test. */
function playwrightImage(repo) {
  try {
    const v = JSON.parse(
      fs.readFileSync(path.join(repo.path, 'node_modules/@playwright/test/package.json'), 'utf8')
    ).version
    return `mcr.microsoft.com/playwright:v${v}-jammy`
  } catch {
    return 'mcr.microsoft.com/playwright:latest'
  }
}

/**
 * Build the run command for either backend.
 *   local  → npx playwright test … (honours headed)
 *   docker → docker run … <image> npx playwright test … (always headless —
 *            a container has no display; the repo is bind-mounted so the
 *            generated playwright-report lands back on the host and stays
 *            servable; --network host lets the run reach the target server).
 * Returns { bin, args, dockerName, image }.
 */
function buildRunCommand(repo, opts) {
  const files = opts.files
  const workers = String(parseInt(opts.workers || '3', 10) || 3)
  if (opts.sandbox === 'docker') {
    const image = playwrightImage(repo)
    const args = [
      'run', '--rm', '--name', CONTAINER_NAME,
      '--network', 'host',
      '-v', `${repo.path}:/work`, '-w', '/work',
      '-e', 'CI=1', '-e', 'HOME=/tmp',
    ]
    if (typeof process.getuid === 'function') {
      args.push('--user', `${process.getuid()}:${process.getgid()}`) // avoid root-owned artifacts
    }
    // --trace=on records a full trace per test (browser screenshots + DOM +
    // network) so each test can be watched step-by-step in the Trace Viewer.
    args.push(image, 'npx', 'playwright', 'test', ...files, '--workers=' + workers, '--reporter=list,html', '--trace=on')
    return { bin: 'docker', args, dockerName: CONTAINER_NAME, image }
  }
  const args = ['playwright', 'test', ...files, '--workers=' + workers, '--reporter=list,html', '--trace=on']
  if (opts.headed) args.push('--headed')
  return { bin: 'npx', args, dockerName: null, image: null }
}

// ─── route handlers ───────────────────────────────────────────────────────────

function handleRepos(res) {
  const repos = loadRepos().map((r) => {
    const v = validateRepoPath(r.path)
    return { id: r.id, name: r.name, path: r.path, valid: v.valid, reasons: v.reasons }
  })
  sendJson(res, 200, repos)
}

/** GET /api/repos/validate?path=... → { valid, reasons } (pre-add check). */
function handleValidate(res, p) {
  sendJson(res, 200, validateRepoPath((p || '').trim()))
}

/** POST /api/repos {name, path, id?} → register a new repo. */
async function handleAddRepo(req, res) {
  const body = JSON.parse(await readBody(req))
  const name = (body.name || '').trim()
  const repoPath = (body.path || '').trim()
  if (!name || !repoPath) return sendJson(res, 400, { error: 'name and path are required' })
  const v = validateRepoPath(repoPath)
  if (!v.valid) return sendJson(res, 400, { error: 'invalid repo: ' + v.reasons.join('; ') })
  const repos = loadRepos()
  if (repos.some((r) => r.path === repoPath)) {
    return sendJson(res, 409, { error: 'a repo with this path is already registered' })
  }
  // Unique id from the supplied id or the name; suffix on collision.
  let id = slugify(body.id || name) || 'repo'
  if (repos.some((r) => r.id === id)) {
    const base = id
    let i = 2
    while (repos.some((r) => r.id === `${base}-${i}`)) i++
    id = `${base}-${i}`
  }
  repos.push({ id, name, path: repoPath })
  writeRepos(repos)
  sendJson(res, 200, { ok: true, id })
}

/** DELETE /api/repos?id=... → unregister a repo (does not touch the repo itself). */
function handleDeleteRepo(res, id) {
  const repos = loadRepos()
  const next = repos.filter((r) => r.id !== id)
  if (next.length === repos.length) return sendJson(res, 404, { error: 'unknown repo' })
  writeRepos(next)
  sendJson(res, 200, { ok: true })
}

/** GET /api/config?repo=ID → current baseUrl + username (never the password). */
function handleGetConfig(res, repo) {
  const envPath = path.join(repo.path, '.env.e2e')
  let baseUrl = ''
  let username = ''
  let hasPassword = false
  try {
    const txt = fs.readFileSync(envPath, 'utf8')
    baseUrl = (txt.match(/^E2E_BASE_URL=(.*)$/m) || [])[1] || ''
    username = (txt.match(/^E2E_USERNAME=(.*)$/m) || [])[1] || ''
    hasPassword = /^E2E_PASSWORD=.+$/m.test(txt)
  } catch {
    /* no .env.e2e yet */
  }
  sendJson(res, 200, { baseUrl: baseUrl.trim(), username: username.trim(), hasPassword })
}

/** POST /api/config {repo, baseUrl, username, password} → write .env.e2e + wipe auth. */
async function handleSaveConfig(req, res) {
  const body = JSON.parse(await readBody(req))
  const repo = findRepo(body.repo)
  if (!repo) return sendJson(res, 404, { error: 'unknown repo' })
  const baseUrl = (body.baseUrl || '').trim().replace(/\/+$/, '')
  const username = (body.username || '').trim()
  const password = body.password || ''
  if (!/^https?:\/\//.test(baseUrl)) {
    return sendJson(res, 400, { error: 'baseUrl must start with http:// or https://' })
  }
  if (!username || !password) {
    return sendJson(res, 400, { error: 'username and password are required' })
  }
  const content =
    `# Written by e2e-dashboard — gitignored. Do not commit.\n` +
    `E2E_BASE_URL=${baseUrl}\n` +
    `E2E_USERNAME=${username}\n` +
    `E2E_PASSWORD=${password}\n`
  fs.writeFileSync(path.join(repo.path, '.env.e2e'), content, { mode: 0o600 })
  // Stored auth state is bound to the OLD url — wipe it so the next run re-logs in.
  try {
    fs.rmSync(path.join(repo.path, 'e2e/.auth'), { recursive: true, force: true })
  } catch {
    /* ignore */
  }
  sendJson(res, 200, { ok: true })
}

/** GET /api/tests?repo=ID → grouped test tree. */
function handleTests(res, repo) {
  const child = runPlaywright(repo, ['--list', '--reporter=json'])
  let out = ''
  child.stdout.on('data', (d) => (out += d))
  child.on('error', (e) => sendJson(res, 500, { error: e.message }))
  child.on('close', () => {
    try {
      const tree = buildTestTree(JSON.parse(out), repo.path)
      sendJson(res, 200, tree)
    } catch (e) {
      sendJson(res, 500, { error: 'failed to parse test list: ' + e.message })
    }
  })
}

/** GET /api/verify?repo=ID (SSE) → run auth-setup project, stream + final result. */
function handleVerify(res, repo) {
  sseInit(res)
  const child = runPlaywright(repo, ['--project=auth-setup', '--reporter=line'])
  child.stdout.on('data', (d) => sseSend(res, 'log', String(d)))
  child.stderr.on('data', (d) => sseSend(res, 'log', String(d)))
  child.on('close', (code) => {
    sseSend(res, 'done', { code, ok: code === 0 })
    res.end()
  })
}

/** Parse the shared run query (files/headed/workers/sandbox/live). */
function runOptsFrom(params) {
  return {
    files: (params.get('files') || '').split(',').map((s) => s.trim()).filter(Boolean),
    headed: params.get('headed') === '1',
    workers: params.get('workers') || '3',
    sandbox: params.get('sandbox') === 'docker' ? 'docker' : 'local',
    live: params.get('live') === '1',
    slowMo: params.get('slowMo') || '350',
  }
}

/**
 * Live view: write a temp Playwright config that extends the repo's config to
 * (a) force a single worker, (b) run headless, (c) expose Chromium's CDP on a
 * fixed port, and (d) apply `slowMo` so each action is paced and actually
 * watchable (CDP screencast only emits on repaint — without slowMo, sub-second
 * tests fly by with almost no frames). We then attach and screencast the
 * test's own browser. Returns the command to run (uses `-c <temp config>`).
 */
function buildLiveCommand(repo, opts) {
  killLivePort() // clear any zombie browser on the fixed debug port before launching
  const slowMo = parseInt(opts.slowMo || '350', 10) || 0
  const cfgPath = path.join(repo.path, LIVE_CONFIG)
  fs.writeFileSync(
    cfgPath,
    `import base from './playwright.config.js'\n` +
      `const u = base.use || {}\nconst lo = u.launchOptions || {}\n` +
      `export default { ...base, workers: 1,\n` +
      `  use: { ...u, headless: true,\n` +
      `    launchOptions: { ...lo, slowMo: ${slowMo}, args: [ ...(lo.args || []), '--remote-debugging-port=${CDP_PORT}' ] } } }\n`
  )
  const args = ['playwright', 'test', ...opts.files, '-c', LIVE_CONFIG, '--workers=1', '--reporter=list,html', '--trace=on']
  return { bin: 'npx', args, dockerName: null, image: null, cfgPath }
}

/** GET /api/run/preview?… → the exact command that WOULD run (no execution). */
function handleRunPreview(res, repo, params) {
  const cmd = buildRunCommand(repo, runOptsFrom(params))
  sendJson(res, 200, {
    bin: cmd.bin,
    args: cmd.args,
    command: cmd.bin + ' ' + cmd.args.join(' '),
    image: cmd.image,
  })
}

/** POST /api/run?…  → start a run. Returns { runId }. Stream via /api/run/stream. */
function handleRunStart(res, repo, params) {
  if (run && !run.done) return sendJson(res, 409, { error: 'a run is already in progress' })
  const opts = runOptsFrom(params)
  // Live view forces a single headless worker on a CDP port (see buildLiveCommand).
  const cmd = opts.live ? buildLiveCommand(repo, opts) : buildRunCommand(repo, opts)
  const id = 'run-' + Date.now()
  run = {
    id, child: null, dockerName: cmd.dockerName, cfgPath: cmd.cfgPath || null,
    lines: [], lineBuf: '', done: false, ok: null, stopped: false, clients: new Set(),
    live: !!opts.live, screenClients: new Set(), lastFrame: null, cdp: null,
  }
  const where = opts.live
    ? `live view: headless + CDP :${CDP_PORT}`
    : opts.sandbox === 'docker'
      ? `sandbox: docker (${cmd.image})`
      : `cwd: ${repo.path}`
  pushLine(`▶ ${cmd.bin} ${cmd.args.join(' ')}\n   (${where})\n\n`)
  if (opts.live) pushLine('📺 Live view: connecting to the test browser… frames will appear shortly.\n\n')
  // "Show browser" (--headed) opens a SEPARATE OS window on the dashboard host —
  // it never appears inside the dashboard, and needs a graphical display.
  if (opts.headed && opts.sandbox === 'local') {
    if (!process.env.DISPLAY && process.platform === 'linux') {
      pushLine(
        '⚠ "Show browser" needs a graphical display, but DISPLAY is not set on the dashboard host — no window can open. The run continues; use "🎞 Report & Traces" to watch it step-by-step.\n\n'
      )
    } else {
      pushLine('🖥 "Show browser": a Chromium window should open on the dashboard host (not inside this page).\n\n')
    }
  }

  const child = spawn(cmd.bin, cmd.args, { cwd: repo.path, env: { ...process.env, FORCE_COLOR: '0' } })
  run.child = child
  if (run.live) startLiveScreencast(repo) // fire-and-forget; attaches once CDP is up
  const flush = (chunk) => {
    run.lineBuf += chunk
    const parts = run.lineBuf.split('\n')
    run.lineBuf = parts.pop()
    parts.forEach((l) => pushLine(l + '\n'))
  }
  child.stdout.on('data', (d) => flush(String(d)))
  child.stderr.on('data', (d) => flush(String(d)))
  child.on('error', (e) => pushLine('spawn error: ' + e.message + '\n'))
  child.on('close', (code) => {
    if (run.lineBuf) { pushLine(run.lineBuf); run.lineBuf = '' }
    teardownLive()
    run.done = true
    run.ok = code === 0
    broadcast('done', { code, ok: run.ok, stopped: run.stopped })
    for (const c of [...run.clients, ...run.screenClients]) c.end()
    run.clients.clear()
    run.screenClients.clear()
  })
  sendJson(res, 200, { runId: id })
}

// ─── live view: CDP screencast of the test's own browser ───────────────────────

function broadcastFrame(b64) {
  if (!run) return
  run.lastFrame = b64
  for (const c of run.screenClients) sseSend(c, 'frame', b64)
}

/**
 * Live view via RAW CDP over the browser-level WebSocket.
 *
 * Two things make this non-trivial, both learned by diagnosis:
 *  1. Playwright RELAUNCHES the browser between projects (e.g. auth-setup →
 *     authenticated), each time on the same debug port — so a single connection
 *     dies after the login phase. We run a RECONNECT LOOP that re-attaches to
 *     whatever browser currently owns the port until the run ends.
 *  2. `Target.setAutoAttach` only reaches the default context, but tests create
 *     a new browser context per test. So we use `Target.setDiscoverTargets`
 *     (global) + explicitly `Target.attachToTarget` each page target.
 * We screencast the most-recently-attached page (bringToFront so headless
 * background pages still emit frames). Node 20 has no global WebSocket → we load
 * the repo's bundled `ws`.
 */
async function startLiveScreencast(repo) {
  let WS
  try {
    const require = createRequire(repo.path + '/package.json')
    WS = require('ws')
  } catch {}
  if (!WS) return pushLine('⚠ Live view unavailable: the `ws` module was not found in the repo.\n')
  run.cdp = { ws: null, stop: false }
  // Smaller, lighter frames → faster encode/transmit/decode → higher effective fps.
  const SCREENCAST = { format: 'jpeg', quality: 50, maxWidth: 960, maxHeight: 600, everyNthFrame: 1 }

  // One CDP connection to the current browser; resolves when that browser exits.
  const connectOnce = (url) =>
    new Promise((resolve) => {
      const ws = new WS(url, { perMessageDeflate: false, maxPayload: 256 * 1024 * 1024 })
      if (run.cdp) run.cdp.ws = ws
      let msgId = 0
      const pageSessions = new Set()
      let active = null
      const send = (method, params, sessionId) => {
        if (ws.readyState !== ws.OPEN) return
        const m = { id: ++msgId, method, params: params || {} }
        if (sessionId) m.sessionId = sessionId
        ws.send(JSON.stringify(m))
      }
      ws.on('open', () => send('Target.setDiscoverTargets', { discover: true }))
      ws.on('message', (raw) => {
        let m
        try { m = JSON.parse(raw) } catch { return }
        if (m.method === 'Target.targetCreated' && m.params.targetInfo.type === 'page') {
          send('Target.attachToTarget', { targetId: m.params.targetInfo.targetId, flatten: true })
        } else if (m.method === 'Target.attachedToTarget' && m.params.targetInfo.type === 'page') {
          const sid = m.params.sessionId
          pageSessions.add(sid)
          // Screencast ONLY the newest page — stop the previous so blank helper
          // pages can't compete or flash; one stream = higher, smoother fps.
          if (active && active !== sid) send('Page.stopScreencast', {}, active)
          active = sid
          send('Page.startScreencast', SCREENCAST, sid)
          send('Page.bringToFront', {}, sid) // headless background pages won't emit otherwise
        } else if (m.method === 'Target.detachedFromTarget') {
          const sid = m.params.sessionId
          pageSessions.delete(sid)
          if (active === sid) {
            active = [...pageSessions].pop() || null
            if (active) { send('Page.startScreencast', SCREENCAST, active); send('Page.bringToFront', {}, active) }
          }
        } else if (m.method === 'Page.screencastFrame') {
          send('Page.screencastFrameAck', { sessionId: m.params.sessionId }, m.sessionId)
          if (m.sessionId === active) broadcastFrame(m.params.data)
        }
      })
      ws.on('close', () => resolve())
      ws.on('error', () => { try { ws.close() } catch {} resolve() })
    })

  // Reconnect loop: re-attach to whatever browser owns the port until run ends.
  while (run && !run.done && run.cdp && !run.cdp.stop) {
    let url = null
    for (let i = 0; i < 40 && run && !run.done && run.cdp && !run.cdp.stop; i++) {
      url = await getBrowserWsUrl()
      if (url) break
      await delay(500)
    }
    if (!url || !run || run.done || !run.cdp || run.cdp.stop) break
    await connectOnce(url) // resolves when this browser instance exits
    await delay(300) // brief gap before the next browser (next project) launches
  }
}

function teardownLive() {
  if (run && run.cdp) {
    run.cdp.stop = true
    try { run.cdp.ws && run.cdp.ws.close() } catch {}
    run.cdp = null
    killLivePort() // don't leave a headless browser holding the debug port
  }
  if (run && run.cfgPath) { try { fs.unlinkSync(run.cfgPath) } catch {} run.cfgPath = null }
}

/** GET /api/run/screen (SSE) → live JPEG frames of the running test browser. */
function handleScreen(res) {
  sseInit(res)
  if (!run || !run.live) { sseSend(res, 'idle', {}); return res.end() }
  run.screenClients.add(res)
  if (run.lastFrame) sseSend(res, 'frame', run.lastFrame)
  res.on('close', () => { if (run) run.screenClients.delete(res) })
}

/**
 * GET /api/run/stream (SSE) → attach to the current run, replaying its buffered
 * output first. Safe to (re)connect any number of times — it never starts or
 * kills a run, so a dropped EventSource just re-attaches and replays.
 */
function handleRunStream(res) {
  sseInit(res)
  if (!run) { sseSend(res, 'idle', {}); return res.end() }
  for (const line of run.lines) sseSend(res, 'log', line) // replay history
  if (run.done) { sseSend(res, 'done', { ok: run.ok, stopped: run.stopped }); return res.end() }
  run.clients.add(res)
  res.on('close', () => { if (run) run.clients.delete(res) })
}

function handleCancel(res) {
  if (run && !run.done && run.child) {
    run.stopped = true
    const child = run.child
    // For docker, killing the `docker run` client does NOT stop the container —
    // kill the container by name; the client then exits and fires 'close'/done.
    if (run.dockerName) spawn('docker', ['kill', run.dockerName], { stdio: 'ignore' })
    // Detach our CDP link + remove the temp live config immediately (don't wait
    // for the process to exit — Playwright's graceful shutdown can take seconds).
    teardownLive()
    child.kill('SIGTERM')
    // Fallback: if it hasn't exited shortly, force-kill so the browser/CDP port
    // can't linger (the live run holds a fixed debug port).
    setTimeout(() => { try { if (!child.killed) child.kill('SIGKILL') } catch {} }, 4000)
    return sendJson(res, 200, { ok: true })
  }
  sendJson(res, 200, { ok: false, error: 'no active run' })
}

/** GET /api/env → host capabilities (used to gate the Docker sandbox option). */
async function handleEnv(res) {
  const docker = await checkDocker()
  sendJson(res, 200, { docker })
}

/** Serve the Playwright HTML report from the repo: /report/:repoId/* */
function handleReport(res, repoId, rest) {
  const repo = findRepo(repoId)
  if (!repo) return sendJson(res, 404, { error: 'unknown repo' })
  const reportDir = path.join(repo.path, 'playwright-report')
  let rel = rest || 'index.html'
  if (rel === '' || rel === '/') rel = 'index.html'
  const filePath = path.normalize(path.join(reportDir, rel))
  if (!filePath.startsWith(reportDir)) return sendJson(res, 403, { error: 'forbidden' })
  fs.readFile(filePath, (err, data) => {
    if (err) return sendJson(res, 404, { error: 'report not found — run tests first' })
    res.writeHead(200, { 'Content-Type': contentType(filePath) })
    res.end(data)
  })
}

function contentType(p) {
  if (p.endsWith('.html')) return 'text/html'
  if (p.endsWith('.js')) return 'text/javascript'
  if (p.endsWith('.css')) return 'text/css'
  if (p.endsWith('.json')) return 'application/json'
  if (p.endsWith('.png')) return 'image/png'
  if (p.endsWith('.svg')) return 'image/svg+xml'
  if (p.endsWith('.woff2')) return 'font/woff2'
  if (p.endsWith('.zip')) return 'application/zip'
  return 'application/octet-stream'
}

function serveStatic(res, name) {
  const filePath = path.join(PUBLIC_DIR, name)
  if (!filePath.startsWith(PUBLIC_DIR)) return sendJson(res, 403, { error: 'forbidden' })
  fs.readFile(filePath, (err, data) => {
    if (err) return sendJson(res, 404, { error: 'not found' })
    res.writeHead(200, { 'Content-Type': contentType(filePath) })
    res.end(data)
  })
}

// ─── server ───────────────────────────────────────────────────────────────────

const server = http.createServer(async (req, res) => {
  try {
    const u = new URL(req.url, `http://${HOST}:${PORT}`)
    const p = u.pathname
    const params = u.searchParams
    const repoParam = () => findRepo(params.get('repo'))

    if (p === '/' || p === '/index.html') return serveStatic(res, 'index.html')
    if (p === '/api/repos/validate') return handleValidate(res, params.get('path'))
    if (p === '/api/repos' && req.method === 'GET') return handleRepos(res)
    if (p === '/api/repos' && req.method === 'POST') return handleAddRepo(req, res)
    if (p === '/api/repos' && req.method === 'DELETE') return handleDeleteRepo(res, params.get('id'))

    if (p === '/api/config' && req.method === 'GET') {
      const repo = repoParam()
      if (!repo) return sendJson(res, 404, { error: 'unknown repo' })
      return handleGetConfig(res, repo)
    }
    if (p === '/api/config' && req.method === 'POST') return handleSaveConfig(req, res)

    if (p === '/api/tests') {
      const repo = repoParam()
      if (!repo) return sendJson(res, 404, { error: 'unknown repo' })
      return handleTests(res, repo)
    }
    if (p === '/api/verify') {
      const repo = repoParam()
      if (!repo) return sendJson(res, 404, { error: 'unknown repo' })
      return handleVerify(res, repo)
    }
    if (p === '/api/env') return handleEnv(res)
    if (p === '/api/run/preview') {
      const repo = repoParam()
      if (!repo) return sendJson(res, 404, { error: 'unknown repo' })
      return handleRunPreview(res, repo, params)
    }
    if (p === '/api/run/stream') return handleRunStream(res)
    if (p === '/api/run/screen') return handleScreen(res)
    if (p === '/api/run' && req.method === 'POST') {
      const repo = repoParam()
      if (!repo) return sendJson(res, 404, { error: 'unknown repo' })
      return handleRunStart(res, repo, params)
    }
    if (p === '/api/cancel' && req.method === 'POST') return handleCancel(res)

    if (p.startsWith('/report/')) {
      const parts = p.replace('/report/', '').split('/')
      const repoId = parts.shift()
      return handleReport(res, repoId, parts.join('/'))
    }

    sendJson(res, 404, { error: 'not found' })
  } catch (e) {
    sendJson(res, 500, { error: e.message })
  }
})

server.listen(PORT, HOST, () => {
  console.log(`\n  E2E Dashboard running →  http://${HOST}:${PORT}\n`)
  console.log(`  Registered repos: ${loadRepos().map((r) => r.id).join(', ') || '(none)'}`)
  console.log(`  Press Ctrl+C to stop.\n`)
})
