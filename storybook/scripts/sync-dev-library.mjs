/**
 * Mirrors the developers' Storybook (the "DEV" tab) for selected components
 * into dev-library/, so the DEV tab shows their pages exactly as published,
 * served from this Storybook (same origin, works offline, does not change when
 * their site changes until this script is run again).
 *
 *   node scripts/sync-dev-library.mjs [sourceUrl]
 *
 * How: opens every docs page and story of the selected components on their site
 * in a headless browser, records every file the pages load, downloads those
 * files (plus their static imports), and writes an index.json that lists only
 * the selected components. The copy's iframe.html is patched so their preview
 * does not talk to our preview (see PATCH below).
 *
 * The components to mirror and how their pages map to ours: stories/_shared/dev-library-map.js
 */
import path from 'node:path'
import fs from 'node:fs'
import { createRequire } from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '..')
const OUT = path.join(root, 'dev-library')
const productRequire = createRequire(path.resolve(root, '../motadata-itsm-frontend-vue3/package.json'))
const { chromium } = productRequire('@playwright/test')
const { DEV_SOURCE, DEV_COMPONENTS } = await import(pathToFileURL(path.join(root, 'stories/_shared/dev-library-map.js')).href)

const SRC = (process.argv[2] || DEV_SOURCE).replace(/\/$/, '')
const devTitles = new Set(DEV_COMPONENTS.filter((c) => c.devTitle).map((c) => c.devTitle))

const index = await (await fetch(`${SRC}/index.json`)).json()
const entries = Object.fromEntries(Object.entries(index.entries).filter(([, e]) => devTitles.has(e.title)))
const missing = [...devTitles].filter((t) => !Object.values(entries).some((e) => e.title === t))
if (missing.length) throw new Error(`Not on ${SRC}: ${missing.join(', ')}`)
console.log(`${Object.keys(entries).length} pages for: ${[...devTitles].join(', ')}`)

// ---- 1. Record what their pages load -------------------------------------
const files = new Set(['iframe.html', 'vite-inject-mocker-entry.js'])
const rel = (u) => {
  if (!u.startsWith(SRC + '/')) return null
  const p = decodeURIComponent(u.slice(SRC.length + 1).split(/[?#]/)[0])
  return p && p !== 'index.json' ? p : null
}
// Prefer an already-downloaded Chromium if the bundled version isn't installed (as smoke-test.mjs).
const pwDir = path.join(process.env.LOCALAPPDATA || '', 'ms-playwright')
const exe =
  process.env.SB_CHROME ||
  (fs.existsSync(pwDir)
    ? fs
        .readdirSync(pwDir)
        .filter((d) => /^chromium-\d+$/.test(d))
        .map((d) => path.join(pwDir, d, 'chrome-win64', 'chrome.exe'))
        .find((p) => fs.existsSync(p))
    : undefined)
const browser = await chromium.launch(exe ? { executablePath: exe } : {})
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
const external = new Set()
page.on('request', (r) => {
  const u = r.url()
  const p = rel(u)
  if (p) files.add(p)
  else if (/^https?:/.test(u) && !u.startsWith(SRC)) external.add(new URL(u).origin)
})
const errors = []
for (const e of Object.values(entries)) {
  const docs = e.type === 'docs'
  const url = `${SRC}/iframe.html?id=${e.id}&viewMode=${docs ? 'docs' : 'story'}`
  await page.goto(url, { waitUntil: 'load' })
  // rendered: docs content / story root has children
  await page
    .waitForFunction((d) => (d ? document.querySelector('#storybook-docs .sbdocs-content') : document.querySelector('#storybook-root')?.children.length), docs, { timeout: 30000 })
    .catch(() => errors.push(`${e.id}: did not render within 30 s`))
  // play functions (behaviour stories) and lazily loaded parts
  await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {})
  await page.waitForTimeout(docs ? 2500 : 1500)
  if (await page.evaluate(() => document.body.classList.contains('sb-show-errordisplay')))
    errors.push(`${e.id}: ${(await page.evaluate(() => document.querySelector('#error-message')?.textContent || '')).slice(0, 120)}`)
  process.stdout.write('.')
}
await browser.close()
console.log(`\n${files.size} files loaded by the pages`)

// ---- 2. Download them, plus static imports of every JS chunk ---------------
fs.rmSync(OUT, { recursive: true, force: true })
const done = new Set()
const notFound = []
const queue = [...files]
async function get(p) {
  const res = await fetch(`${SRC}/${p.split('/').map(encodeURIComponent).join('/')}`)
  // 404 on their site too (e.g. the Avatar story that shows a broken image): keep it missing
  if (res.status === 404) return null
  if (!res.ok) throw new Error(`${res.status} ${p}`)
  return Buffer.from(await res.arrayBuffer())
}
while (queue.length) {
  const batch = queue.splice(0, 16).filter((p) => !done.has(p))
  batch.forEach((p) => done.add(p))
  await Promise.all(
    batch.map(async (p) => {
      const buf = await get(p)
      if (!buf) return void notFound.push(p)
      const dest = path.join(OUT, p)
      fs.mkdirSync(path.dirname(dest), { recursive: true })
      fs.writeFileSync(dest, buf)
      if (!p.endsWith('.js')) return
      // static imports: import ... from "./x.js" / import "./x.js"
      const dir = path.posix.dirname(p)
      for (const m of buf.toString('utf8').matchAll(/(?:from|import)\s*["'](\.\.?\/[^"']+)["']/g)) {
        const dep = path.posix.normalize(path.posix.join(dir, m[1]))
        if (!done.has(dep) && !queue.includes(dep)) queue.push(dep)
      }
    })
  )
}

// ---- 3. index.json with only the mirrored components -----------------------
fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify({ ...index, entries }))

// ---- 4. PATCH: their preview must not post to our preview ------------------
// A Storybook preview sends its channel messages to window.parent. Inside our
// preview that would be our preview, which would take them for messages from
// our manager. Making the copy believe it is the top window keeps it standalone.
const iframePath = path.join(OUT, 'iframe.html')
let html = fs.readFileSync(iframePath, 'utf8')
const PATCH = `<script>/* dev-library: run standalone inside the ServiceOps Storybook */try{Object.defineProperty(window,'parent',{get:function(){return window},configurable:true})}catch(e){}</script>`
html = html.replace(/<head>/i, `<head>${PATCH}`)
fs.writeFileSync(iframePath, html)

const size = [...done].filter((p) => !notFound.includes(p)).reduce((s, p) => s + fs.statSync(path.join(OUT, p)).size, 0)
fs.writeFileSync(
  path.join(OUT, 'SOURCE.json'),
  JSON.stringify({ source: SRC, syncedAt: new Date().toISOString(), components: [...devTitles], files: done.size - notFound.length, missingOnSource: notFound }, null, 2)
)
console.log(`Saved ${done.size - notFound.length} files (${(size / 1048576).toFixed(1)} MB) to dev-library/`)
if (external.size) console.log(`Also loaded from other sites (not copied): ${[...external].join(", ")}`)
if (errors.length) console.log(`Pages that showed an error on ${SRC}:\n  ${errors.join('\n  ')}`)
