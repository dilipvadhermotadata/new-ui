// Debug one story: prints console output, page errors and failed requests.
//   node scripts/debug-story.mjs <story-id> [seconds]
import path from 'node:path'; import fs from 'node:fs'
import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url'
const here = path.dirname(fileURLToPath(import.meta.url))
const { chromium } = createRequire(path.resolve(here, '../../motadata-itsm-frontend-vue3/package.json'))('@playwright/test')
const pw = path.join(process.env.LOCALAPPDATA || '', 'ms-playwright')
const exe = fs.existsSync(pw) ? fs.readdirSync(pw).filter(d => /^chromium-\d+$/.test(d)).map(d => path.join(pw, d, 'chrome-win64', 'chrome.exe')).find(p => fs.existsSync(p)) : undefined
const [id = 'components-general-button--variants', secs = '45'] = process.argv.slice(2)
const b = await chromium.launch(exe ? { executablePath: exe } : {}); const p = await b.newPage()
p.on('console', m => console.log('[console.' + m.type() + ']', m.text().slice(0, 400)))
p.on('pageerror', e => console.log('[pageerror]', e.message.slice(0, 400)))
p.on('requestfailed', r => console.log('[reqfail]', r.url().slice(0, 200), r.failure()?.errorText))
p.on('response', r => r.status() >= 400 && console.log('[http ' + r.status() + ']', r.url().slice(0, 200)))
p.on('framenavigated', f => f === p.mainFrame() && console.log('[nav]', f.url().slice(0, 120)))
await p.goto(`http://localhost:6010/iframe.html?id=${id}&viewMode=story`).catch(e => console.log('goto', e.message))
await p.waitForTimeout(+secs * 1000)
console.log('requests:', JSON.stringify(await p.evaluate(() => window.__sbRequestLog).catch(() => null)))
console.log('auth:', await p.evaluate(() => localStorage.length).catch(() => null))
console.log('body class:', await p.evaluate(() => document.body.className).catch(e => e.message))
console.log('root html:', (await p.evaluate(() => document.querySelector('#storybook-root')?.innerHTML || '').catch(() => '')).slice(0, 600))
await b.close()
