// Builds CSV + extra stats from inv.json and the product source.
import fs from 'node:fs'
import path from 'node:path'
const [, , ROOT, S, OUTDIR] = process.argv
const inv = JSON.parse(fs.readFileSync(path.join(S, 'inv.json'), 'utf8'))
const dev = JSON.parse(fs.readFileSync(path.join(S, 'devsb', 'index.json'), 'utf8'))
const devTitles = Object.values(dev.entries).map((e) => e.title + ' ' + e.name).join('\n')
const SRC = path.join(ROOT, 'motadata-itsm-frontend-vue3', 'src')
const SB = path.join(ROOT, 'storybook', 'stories')
const walk = (d, a = []) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) { if (!/node_modules|__tests__/.test(e.name)) walk(p, a) } else if (/\.(vue|js|mdx)$/.test(e.name)) a.push(p) } return a }
const sbText = walk(SB).map((f) => fs.readFileSync(f, 'utf8')).join('\n')

// Button extras
let shadowOff = 0, importantCls = 0, total = 0
for (const f of walk(SRC).filter((f) => f.endsWith('.vue'))) {
  const t = fs.readFileSync(f, 'utf8')
  for (const m of t.matchAll(/<(?:MButton|m-button)\b((?:[^>"']|"[^"]*"|'[^']*')*)>/g)) {
    total++
    if (/:shadow="false"/.test(m[1])) shadowOff++
    const cls = (m[1].match(/\sclass="([^"]*)"/) || [])[1] || ''
    if (/(^|\s)!/.test(cls)) importantCls++
  }
}

const devHas = (name) => new RegExp(`\\b${name.replace(/^M(?=[A-Z])/, '')}\\b|\\b${name}\\b`).test(devTitles)
const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
const rows = [['layer', 'component', 'file / folder', 'product uses (tags)', 'product files', 'imported by (files)', 'status', 'in our Storybook', 'in dev Storybook']]
const status = (n) => (n === 0 ? 'UNUSED' : n <= 2 ? 'RARE (1-2 files)' : 'USED')
for (const c of inv.uiLib) rows.push(['1 UI library (M*)', c.name, 'motadata-ui-vue3/src/components/' + c.folder, c.productUses, c.productFiles, '', status(c.productFiles), c.storybook ? 'yes' : 'no', devHas(c.name) ? 'yes' : 'no'])
for (const c of [...inv.globals, ...inv.extraGlobals]) {
  const files = c.productFiles + (c.importedDirectly || 0)
  rows.push(['2 Global Floto*', c.name, c.file, c.productUses, c.productFiles, c.importedDirectly || 0, status(files), c.storybook ? 'yes' : 'no', devHas(c.name) ? 'yes' : 'no'])
}
const kebab = (s) => s.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()
for (const c of inv.others.sort((a, b) => a.area.localeCompare(b.area) || b.importers - a.importers)) {
  const base = path.basename(c.file, '.vue')
  const inSb = new RegExp(`${base.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(\\.vue)?['"]|<${c.name}[\\s/>]|<${kebab(c.name)}[\\s/>]`).test(sbText)
  const layer = c.area === 'shared' ? '3 Shared (src/components)' : c.area === 'module' ? '4 Module-local (src/modules)' : '5 Views / other'
  rows.push([layer, c.name, c.file, '', '', c.importers, c.importers ? status(c.importers) : c.testOnly ? 'UNUSED (tests only)' : 'UNUSED', inSb ? 'yes' : 'no', ''])
}
fs.mkdirSync(OUTDIR, { recursive: true })
fs.writeFileSync(path.join(OUTDIR, 'component-inventory.csv'), '﻿' + rows.map((r) => r.map(esc).join(',')).join('\r\n'))
const shared = rows.filter((r) => r[0].startsWith('3'))
console.log(JSON.stringify({ total, shadowOff, importantCls, sharedInSb: shared.filter((r) => r[7] === 'yes').length, shared: shared.length,
  devMissingUi: inv.uiLib.filter((c) => !devHas(c.name)).map((c) => c.name),
  devMissingGlobals: inv.globals.filter((c) => !devHas(c.name)).map((c) => c.name) }))
