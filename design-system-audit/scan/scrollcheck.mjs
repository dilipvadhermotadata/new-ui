import path from 'node:path'; import fs from 'node:fs'; import { createRequire } from 'node:module'
const root = process.argv[2]
const req = createRequire(path.join(root, 'motadata-itsm-frontend-vue3/package.json'))
const { chromium } = req('@playwright/test')
const pw = path.join(process.env.LOCALAPPDATA, 'ms-playwright')
const exe = fs.readdirSync(pw).filter(d=>/^chromium-\d+$/.test(d)).map(d=>path.join(pw,d,'chrome-win64','chrome.exe')).find(p=>fs.existsSync(p))
const index = await (await fetch('http://localhost:6010/index.json')).json()
const docs = Object.values(index.entries).find(e=>e.type==='docs' && e.id.includes('colors'))
const b = await chromium.launch({ executablePath: exe })
const p = await b.newPage({ viewport: { width: 1200, height: 600 } })
for (const id of [docs.id]) {
  await p.goto(`http://localhost:6010/iframe.html?id=${id}&viewMode=docs`); await p.waitForTimeout(6000)
  const r = await p.evaluate(() => { const before = scrollY; scrollTo(0, 500); return { id: location.search, bodyOverflow: getComputedStyle(document.body).overflow, scrollHeight: document.documentElement.scrollHeight, before, after: scrollY } })
  console.log(r)
}
await b.close()
