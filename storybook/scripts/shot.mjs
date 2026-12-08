// Screenshot any Storybook URL path (story or docs), e.g.
//   node scripts/shot.mjs "iframe.html?id=components-general-button--variants&globals=theme:Dark" out.png
import path from 'node:path'; import fs from 'node:fs'
import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url'
const here = path.dirname(fileURLToPath(import.meta.url))
const { chromium } = createRequire(path.resolve(here, '../../motadata-itsm-frontend-vue3/package.json'))('@playwright/test')
const pw = path.join(process.env.LOCALAPPDATA || '', 'ms-playwright')
const exe = fs.existsSync(pw) ? fs.readdirSync(pw).filter(d => /^chromium-\d+$/.test(d)).map(d => path.join(pw, d, 'chrome-win64', 'chrome.exe')).find(p => fs.existsSync(p)) : undefined
const [url, out = 'shot.png', wait = '6000'] = process.argv.slice(2)
const b = await chromium.launch(exe ? { executablePath: exe } : {})
const p = await b.newPage({ viewport: { width: 1280, height: 900 } })
const errs = []; p.on('pageerror', e => errs.push(e.message))
await p.goto(`http://localhost:6010/${url}`); await p.waitForTimeout(+wait)
await p.screenshot({ path: out, fullPage: true }); await b.close()
console.log('saved', out, errs.length ? 'ERRORS: ' + errs.slice(0, 3).join(' | ') : 'no page errors')
