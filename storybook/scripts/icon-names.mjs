// Prints every icon name <MIcon name="..."> can render (default `fal` type):
// the Lucide registry plus Font Awesome Light, read from the running Storybook.
//   node scripts/icon-names.mjs > icon-names.txt
import path from 'node:path'; import fs from 'node:fs'
import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url'
const here = path.dirname(fileURLToPath(import.meta.url))
const { chromium } = createRequire(path.resolve(here, '../../motadata-itsm-frontend-vue3/package.json'))('@playwright/test')
const pw = path.join(process.env.LOCALAPPDATA || '', 'ms-playwright')
const exe = fs.existsSync(pw) ? fs.readdirSync(pw).filter(d => /^chromium-\d+$/.test(d)).map(d => path.join(pw, d, 'chrome-win64', 'chrome.exe')).find(p => fs.existsSync(p)) : undefined
const b = await chromium.launch(exe ? { executablePath: exe } : {}); const p = await b.newPage()
await p.goto('http://localhost:6010/iframe.html?id=components-general-button--playground&viewMode=story')
await p.waitForFunction(() => document.body.classList.contains('sb-show-main'), null, { timeout: 60000 })
await p.waitForTimeout(1500)
const regUrl = '/@fs/' + path.resolve(here, '../../motadata-ui-vue3/src/components/Icon/lucide-registry.js').split(path.sep).join('/')
const names = await p.evaluate(async (u) => {
  const { lucideRegistry } = await import(u)
  const fa = window.___FONT_AWESOME___?.styles?.fal || {}
  return [...new Set([...Object.keys(lucideRegistry), ...Object.keys(fa)])].sort()
}, regUrl)
console.log(names.join('\n')); await b.close()
