/**
 * Smoke test: opens every story in a headless browser and reports render
 * errors, uncaught exceptions and failing `play` interaction tests.
 *
 *   node scripts/smoke-test.mjs [baseUrl] [--shots] [--filter=button] [--workers=4]
 *
 * Uses the Playwright install that ships with the product app.
 */
import path from 'node:path'
import fs from 'node:fs'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const productRequire = createRequire(path.resolve(here, '../../motadata-itsm-frontend-vue3/package.json'))
const { chromium } = productRequire('@playwright/test')

const args = process.argv.slice(2)
const base = (args.find((a) => a.startsWith('http')) || 'http://localhost:6010').replace(/\/$/, '')
const shots = args.includes('--shots')
const filter = (args.find((a) => a.startsWith('--filter=')) || '').split('=')[1]
const workers = Number((args.find((a) => a.startsWith('--workers=')) || '--workers=1').split('=')[1]) || 1
const shotDir = path.resolve(here, '../smoke-shots')
if (shots) fs.mkdirSync(shotDir, { recursive: true })

const index = await (await fetch(`${base}/index.json`)).json()
let entries = Object.values(index.entries).filter((e) => e.type === 'story')
if (filter) entries = entries.filter((e) => e.id.includes(filter))
// --ids=<file>: only these story ids (one per line).
// --skip=<log>: skip ids already reported ok/FAIL in an earlier run's log.
const opt = (name) => (args.find((a) => a.startsWith(`--${name}=`)) || '').slice(name.length + 3)
const readIds = (f, re) =>
  new Set(fs.readFileSync(f, 'utf8').split(/\r?\n/).map((l) => (re ? (l.match(re) || [])[1] : l.trim())).filter(Boolean))
if (opt('ids')) {
  const only = readIds(opt('ids'))
  entries = entries.filter((e) => only.has(e.id))
}
if (opt('skip')) {
  const done = readIds(opt('skip'), /^(?:ok  |FAIL) (\S+)/)
  entries = entries.filter((e) => !done.has(e.id))
}

const IGNORE = /ResizeObserver loop|Download the Vue Devtools|\[Vue warn\]|favicon|Failed to load resource|ERR_CONNECTION_REFUSED|api\//i
// Known UI-library / product warnings — listed once per run as findings for the
// product team, not story failures:
//   MSelect passes `dropdownClassName` and binds @search on every select;
//   MTreeSelect declares `multiple` as Boolean without a default, so Vue passes
//     false and every treeCheckable use warns (motadata-ui-vue3 TreeSelect.vue);
//   MUpload passes the deprecated `:remove` prop (motadata-ui-vue3 Upload);
//   the export popover uses the unregistered icon `file-pdf`
//     (motadata-itsm-frontend-vue3 src/components/_base-export-popover.vue).
const LIBRARY_WARN = /`dropdownClassName` is deprecated|`onSearch` should work with `showSearch`|`multiple` will always be `true` when `treeCheckable`|Upload\] `remove` props is deprecated|iconName: file-pdf/
const libraryWarnings = new Set()

// Prefer an already-downloaded Chromium if the bundled version isn't installed.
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
const INIT = () => {
  window.__sb = { done: false, errors: [] }
  const attach = () => {
    const ch = window.__STORYBOOK_ADDONS_CHANNEL__
    if (!ch) return setTimeout(attach, 20)
    const err = (label) => (e) => window.__sb.errors.push(label + ': ' + (e?.message || e?.description || e?.title || JSON.stringify(e)).slice(0, 400))
    ch.on('storyErrored', err('render error'))
    ch.on('storyThrewException', err('exception'))
    ch.on('playFunctionThrewException', err('play failed'))
    ch.on('storyMissing', err('story missing'))
    ch.on('storyFinished', (e) => {
      if (e?.status === 'error' && !window.__sb.errors.length) window.__sb.errors.push('story finished with errors')
      window.__sb.done = true
    })
  }
  attach()
}
const failures = []
const queue = [...entries]

async function worker() {
  const page = await browser.newPage({ viewport: { width: 1200, height: 800 } })
  // Record Storybook's own lifecycle events from the preview channel.
  await page.addInitScript(INIT)
  for (let e = queue.shift(); e; e = queue.shift()) {
  const errors = []
  const onErr = (err) => errors.push(String(err.message || err))
  const onConsole = (m) => {
    if (m.type() !== 'error' || IGNORE.test(m.text())) return
    if (LIBRARY_WARN.test(m.text())) return libraryWarnings.add(m.text().slice(0, 140))
    errors.push(m.text())
  }
  // Errors from a page that Vite reloaded away are not the story's errors.
  const onNav = (fr) => fr === page.mainFrame() && errors.splice(0)
  page.on('pageerror', onErr)
  page.on('console', onConsole)
  page.on('framenavigated', onNav)
  await page.goto(`${base}/iframe.html?id=${e.id}&viewMode=story`, { waitUntil: 'domcontentloaded' }).catch((err) => errors.push('navigation: ' + String(err.message).split(String.fromCharCode(10))[0]))
  // Vite may reload the page while it optimizes newly discovered deps; that
  // destroys the execution context, so keep waiting until a real deadline.
  const deadline = Date.now() + 60000
  let finished = false
  while (!finished && Date.now() < deadline) {
    try {
      await page.waitForFunction(() => window.__sb?.done || window.__sb?.errors.length, null, {
        timeout: Math.max(1000, deadline - Date.now()),
      })
      await page.waitForTimeout(600)
      await page.evaluate(() => 1) // still the same document?
      finished = true
    } catch {
      await page.waitForTimeout(500)
    }
  }
  if (!finished) errors.push('timed out waiting for story to render')
  const display = await page.evaluate(() =>
    document.body.classList.contains('sb-show-errordisplay')
      ? document.querySelector('#error-message')?.textContent + ' ' + (document.querySelector('#error-stack')?.textContent || '').slice(0, 300)
      : null
  )
  if (display) errors.push(display.trim())
  errors.push(...(await page.evaluate(() => window.__sb?.errors || [])))
  if (shots) await page.screenshot({ path: path.join(shotDir, `${e.id}.png`), fullPage: true })
  page.off('pageerror', onErr)
  page.off('console', onConsole)
  page.off('framenavigated', onNav)
  const status = errors.length ? 'FAIL' : 'ok  '
  console.log(`${status} ${e.id}${errors.length ? '\n       ' + [...new Set(errors)].slice(0, 3).join('\n       ') : ''}`)
  if (errors.length) failures.push(e.id)
  }
  await page.close()
}

await Promise.all(Array.from({ length: workers }, worker))
await browser.close()
if (libraryWarnings.size) console.log(`\nUI-library warnings (not story failures):\n  ${[...libraryWarnings].join('\n  ')}`)
console.log(`\n${entries.length - failures.length}/${entries.length} stories rendered cleanly.`)
process.exit(failures.length ? 1 : 0)
