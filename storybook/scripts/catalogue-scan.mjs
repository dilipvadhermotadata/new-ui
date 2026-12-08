/**
 * Builds the "All components" catalogue: one row per component in the frontend
 * (UI library M*, global Floto*, shared src/components, module-local
 * src/modules, views / other), with usage, status, Storybook coverage and the
 * Suggested design system mapping.
 *
 *   node scripts/catalogue-scan.mjs
 *
 * Writes:
 *   stories/_shared/catalogue.json                (read by Design System Audit/All components)
 *   ../design-system-audit/component-catalogue.csv
 *
 * Re-run after adding stories or Suggested specs. Uses
 * ../design-system-audit/scan/inventory.mjs for the component list and
 * stories/_shared/usage.json (scripts/usage-scan.mjs) for tag counts.
 * Story ids come from http://localhost:6011/index.json (or 6010) when a
 * Storybook is running; otherwise ids are derived from story titles.
 */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath, pathToFileURL } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const SBROOT = path.resolve(HERE, '..')
const ROOT = path.resolve(SBROOT, '..')
const PRODUCT = path.join(ROOT, 'motadata-itsm-frontend-vue3')
const SRC = path.join(PRODUCT, 'src')
const UI = path.join(ROOT, 'motadata-ui-vue3', 'src')
const STORIES = path.join(SBROOT, 'stories')
const SPECS = path.join(STORIES, '_proposed', 'specs')
const norm = (p) => path.resolve(p).replace(/\\/g, '/').toLowerCase()

const CLS = await import(pathToFileURL(path.join(STORIES, '_proposed', 'classification.js')).href).catch(() => ({ nonVisual: [], unused: [], thirdParty: [] }))

// ---------- 1. inventory ----------
const invFile = path.join(os.tmpdir(), `catalogue-inv-${process.pid}.json`)
execFileSync(process.execPath, [path.join(ROOT, 'design-system-audit', 'scan', 'inventory.mjs'), ROOT, invFile], { stdio: 'inherit' })
const inv = JSON.parse(fs.readFileSync(invFile, 'utf8'))
fs.rmSync(invFile, { force: true })
const usage = JSON.parse(fs.readFileSync(path.join(STORIES, '_shared', 'usage.json'), 'utf8')).components

// ---------- 2. story files: title, imports, tag text ----------
function walk(dir, acc = []) {
  if (!fs.existsSync(dir)) return acc
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name === 'node_modules' || e.name.startsWith('.')) continue
    const p = path.join(dir, e.name)
    if (e.isDirectory()) walk(p, acc)
    else if (/\.(js|mjs|mdx)$/.test(e.name)) acc.push(p)
  }
  return acc
}
const ALIASES = [
  ['@ui', UI], ['@motadata/ui', UI], ['@src', SRC], ['@state', path.join(SRC, 'state')], ['@utils', path.join(SRC, 'utils')],
  ['@modules', path.join(SRC, 'modules')], ['@plugins', path.join(SRC, 'plugins')], ['@composables', path.join(SRC, 'composables')],
  ['@views', path.join(SRC, 'views')], ['@components', path.join(SRC, 'components')], ['@router', path.join(SRC, 'router')],
  ['@api', path.join(SRC, 'api')], ['@assets', path.join(SRC, 'assets')], ['@sb', path.join(STORIES, '_shared')], ['@', SRC],
]
function resolveSpec(spec, fromFile) {
  let base
  if (spec.startsWith('.')) base = path.resolve(path.dirname(fromFile), spec)
  else {
    const a = ALIASES.find(([k]) => spec === k || spec.startsWith(k + '/'))
    if (!a) return null
    base = path.join(a[1], spec.slice(a[0].length))
  }
  for (const c of [base, base + '.vue', base + '.js', path.join(base, 'index.js'), path.join(base, 'index.vue')])
    if (fs.existsSync(c) && fs.statSync(c).isFile()) return norm(c)
  return null
}
const SPEC_RE = /(?:from\s*|import\s*\(\s*|import\s+)['"`]([^'"`]+)['"`]/g
const storyFiles = walk(STORIES)
  .filter((f) => /\.stories\.(js|mjs)$|\.mdx$/.test(f) && !f.includes(`${path.sep}_`))
  .map((f) => {
    const text = fs.readFileSync(f, 'utf8')
    const title = (text.match(/^\s*title:\s*['"]([^'"]+)['"]/m) || text.match(/<Meta\s+title=["']([^"']+)/) || [])[1] || null
    const imports = new Set()
    for (const m of text.matchAll(SPEC_RE)) { const r = resolveSpec(m[1], f); if (r) imports.add(r) }
    const component = (text.match(/^\s*component:\s*(\w+)/m) || [])[1] || null
    const importPath = './' + path.relative(SBROOT, f).replace(/\\/g, '/')
    return { f, text, title, imports, component, importPath }
  })

// story ids from a running Storybook (best), else derived from the title
async function loadIndex() {
  for (const port of [6011, 6010]) {
    try {
      const r = await fetch(`http://localhost:${port}/index.json`, { signal: AbortSignal.timeout(4000) })
      if (r.ok) return (await r.json()).entries
    } catch {}
  }
  return null
}
const entries = await loadIndex()
const sanitize = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
function storyIdFor(sf) {
  if (entries) {
    const list = Object.values(entries).filter((e) => e.importPath === sf.importPath && e.type === 'story')
    const pick = list.find((e) => e.id.endsWith('--all-variants')) || list.find((e) => !/--docs$/.test(e.id)) || list[0]
    if (pick) return pick.id
  }
  return sf.title ? `${sanitize(sf.title)}--all-variants` : null
}

const kebab = (s) => s.replace(/([a-z0-9])([A-Z])/g, '$1-$2').replace(/([A-Z])([A-Z][a-z])/g, '$1-$2').toLowerCase()
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const short = (name) => name.replace(/^(Floto|M)(?=[A-Z])/, '').toLowerCase()
const lastSeg = (t) => (t || '').split('/').pop().toLowerCase().replace(/[^a-z0-9]/g, '')

/** Best story file for a component: one that imports its file, or (for library and global components) uses its tag. */
function findStory(name, fileNorm, byTag) {
  let cands = fileNorm ? storyFiles.filter((s) => s.imports.has(fileNorm)) : []
  if (!cands.length && byTag) {
    const re = new RegExp(`<(?:${esc(name)}|${esc(kebab(name))})[\\s/>]|\\b${esc(name)}\\b`)
    cands = storyFiles.filter((s) => re.test(s.text))
  }
  if (!cands.length) return null
  const want = short(name)
  const best =
    cands.find((s) => s.component === name) ||
    cands.find((s) => lastSeg(s.title) === want) ||
    cands.find((s) => lastSeg(s.title).replace(/s$/, '') === want.replace(/s$/, '')) ||
    cands.find((s) => s.f.includes(`${path.sep}components${path.sep}`) || s.f.includes(`${path.sep}product${path.sep}`)) ||
    cands[0]
  return { title: best.title, storyId: storyIdFor(best) }
}

// ---------- 3. Suggested specs (static parse; the story re-checks at runtime) ----------
function stringsOf(src, ident, seen = new Set()) {
  if (seen.has(ident)) return []
  seen.add(ident)
  const m = src.match(new RegExp(`const\\s+${ident}\\s*=\\s*([\\s\\S]*?)\\n(?:const|export|function|\\/\\*\\*|//)`))
  if (!m) return []
  const out = [...m[1].matchAll(/'([A-Z]\w+)'/g)].map((x) => x[1])
  for (const id of m[1].matchAll(/\b([A-Z][A-Z0-9_]*)\b/g)) out.push(...stringsOf(src, id[1], seen))
  return out
}
const specs = []
if (fs.existsSync(SPECS)) {
  for (const f of fs.readdirSync(SPECS).filter((f) => f.endsWith('.js'))) {
    const src = fs.readFileSync(path.join(SPECS, f), 'utf8')
    const id = (src.match(/^\s*id:\s*'([^']+)'/m) || [])[1] || f.replace(/\.js$/, '')
    const title = (src.match(/^\s*title:\s*'([^']+)'/m) || [])[1] || id
    const group = (src.match(/^\s*group:\s*'([^']+)'/m) || [])[1] || ''
    const rep = (src.match(/^\s*replaces:\s*([^\n]+(?:\n(?!\s*\w+:)[^\n]*)*)/m) || [])[1] || ''
    const names = new Set([...rep.matchAll(/'([A-Z]\w+)'/g)].map((x) => x[1]))
    for (const idm of rep.matchAll(/\b([A-Z][A-Z0-9_]*)\b/g)) for (const n of stringsOf(src, idm[1])) names.add(n)
    // rule-based lists (Select: every Floto*Picker|Selector that is not a date/time picker)
    const ruleMatch = src.match(/\/\^Floto\\w\*\(Picker\|Selector\)\$\//)
    const rules = []
    if (ruleMatch) {
      const DATE_LIKE = /Date|Time(?!Zone)|Daytime|EstimatedTime/
      const excluded = [...(src.match(/n !== '(\w+)'/g) || [])].map((s) => s.match(/'(\w+)'/)[1])
      rules.push((n) => /^Floto\w*(Picker|Selector)$/.test(n) && !DATE_LIKE.test(n) && !excluded.includes(n))
    }
    // namesMatching(/re/) helper calls
    for (const m of src.matchAll(/namesMatching\(\s*\/((?:\\\/|[^/])+)\/([a-z]*)\s*\)/g)) {
      try { const re = new RegExp(m[1], m[2]); rules.push((n) => re.test(n)) } catch {}
    }
    specs.push({ id, title, group, names, rules })
  }
}
const specFor = (name) => specs.find((s) => s.names.has(name)) || specs.find((s) => s.rules.some((r) => r(name) && usage[name])) || null
const specIds = new Set(specs.map((s) => s.id))

// ---------- 4. classification ----------
function readVue(rel) {
  try { return fs.readFileSync(path.join(ROOT, rel), 'utf8') } catch { return '' }
}
function nonVisual(text) {
  if (!text) return false
  const tpl = text.match(/<template[^>]*>([\s\S]*)<\/template>/)
  if (!tpl) return !/\bh\(|\brender\s*[(:]|createVNode|<[A-Z]\w*[\s/>]/.test(text)
  const body = tpl[1].replace(/<!--[\s\S]*?-->/g, '').replace(/\s+/g, ' ').trim()
  return body === '' || /^(<slot[^>]*\/>|<slot[^>]*>\s*<\/slot>)( ?<slot[^>]*\/>)*$/.test(body)
}
const BUILT = [
  [/(Picker|Selector|Select|Dropdown|Combo)$/, 'Select'],
  [/Drawer$/, 'Drawer'],
  [/(Modal|Dialog)$|Confirm/, 'Dialog'],
  [/(Table|List|Grid|ListItem|Rows?)$/, 'DataTable'],
  [/(Skeleton|Loader|Loading|Spinner)/, 'Loading'],
  [/Empty|NoData/, 'EmptyState'],
  [/(Tag|Tags|Pill|Badge|Chip)$|Status/, 'Badge'],
  [/Avatar/, 'Avatar'],
  [/Card$/, 'Card'],
  [/Tabs?$/, 'Tabs'],
  [/Menu$/, 'Menu'],
  [/Header/, 'PageHeader'],
  [/Editor$/, 'RichTextEditor'],
  [/(Upload|Uploader|Attachment)/, 'FileUpload'],
  [/(Button|Btn)$/, 'Button'],
  [/Tooltip/, 'Tooltip'],
  [/Popover|Popper/, 'Popover'],
  [/Alert|Banner/, 'Alert'],
  [/Toast|Notification/, 'Toast'],
  [/Link$/, 'Link'],
  [/Icon$/, 'Icon'],
  [/Switch|Toggle/, 'Switch'],
  [/Checkbox/, 'Checkbox'],
  [/Radio/, 'Radio'],
  [/Date|Time(?!r|line)|Calendar/, 'DatePicker'],
  [/Accordion|Collapse|Expand/, 'Accordion'],
  [/Steps?$|Stepper/, 'Steps'],
  [/Timeline/, 'Timeline'],
  [/Form$|FormItem|Field$|Input$/, 'FormField'],
  [/Search|Filter/, 'SearchFilter'],
  [/Layout|Shell|Sidebar|SideBar|Nav/, 'AppShell'],
  [/Divider|Separator/, 'Divider'],
  [/Progress/, 'Progress'],
  [/Slider/, 'Slider'],
]
const NONVISUAL_NAME = /(Provider|Consumer|Handler|Checker|Manager|Mixin|Listener|Tracker|Watcher|Observer|Resolver)$/
const DATAVIZ = /Chart|Graph|Widget|Gauge|Sparkline|Heatmap|Kpi|Funnel|Pie|Treemap/
const FEATURE_PATH = /\/(workflow|topology|canvas|flow|relationship|diagram|dashboard-designer|form-designer)\b/i
const FEATURE_NAME = /Editor|Canvas|Builder|Designer|Node|Edge|Flow|Diagram/

function classify(name, file, layer, st) {
  const tp = CLS.thirdParty.find((x) => x.name === name)
  if (tp) return { type: 'third-party', target: tp.into, label: `Third-party (${tp.from}), used inside ${tp.into}`, note: tp.note }
  const un = CLS.unused.find((x) => x.name === name)
  if (un) return { type: 'unused', target: un.into, label: un.into ? `Unused → folded into ${un.into}` : 'Unused → removed', note: un.note }
  const spec = specFor(name)
  if (spec) return { type: 'replaced', target: spec.id, label: spec.title }
  const nv = CLS.nonVisual.find((x) => x.name === name)
  if (nv) return { type: 'logic-only', target: null, label: 'Logic only (kept)', note: nv.note }
  const text = layer === 'library' ? '' : readVue(file)
  const hit = BUILT.find(([re]) => re.test(name))
  if (st === 'UNUSED' || st === 'TESTS ONLY') return { type: 'unused', target: hit ? hit[1] : null, label: 'Unused → removed' }
  if (NONVISUAL_NAME.test(name) || nonVisual(text)) return { type: 'logic-only', target: null, label: 'Logic only (kept)' }
  if (FEATURE_PATH.test(file) && FEATURE_NAME.test(name)) return { type: 'feature', target: null, label: 'Feature (kept, rebuilt from Suggested parts)' }
  if (DATAVIZ.test(name)) return { type: 'data-viz', target: null, label: 'Data viz (separate chart system)' }
  if (hit) return { type: 'built-from', target: hit[1], label: `Built from ${hit[1]}` }
  return { type: 'feature', target: null, label: 'Feature (kept, rebuilt from Suggested parts)' }
}

// ---------- 5. rows ----------
const status = (n, testOnly) => (n >= 3 ? 'USED' : n >= 1 ? 'RARE' : testOnly ? 'TESTS ONLY' : 'UNUSED')
const rows = []
const LAYERS = { library: 'UI library (M*)', global: 'Global Floto*', shared: 'Shared (src/components)', module: 'Module (src/modules)', other: 'Views / other' }

for (const c of inv.uiLib) {
  const dir = path.join(UI, 'components', c.folder || '')
  const sb = findStory(c.name, null, true)
  rows.push({
    name: c.name, layer: 'library', file: `motadata-ui-vue3/src/components/${c.folder || ''}`,
    uses: usage[c.name]?.uses ?? c.productUses, files: c.productFiles, status: status(c.productFiles),
    inStorybook: !!sb, storyId: sb?.storyId || null, storyTitle: sb?.title || null,
    ...pickMap(classify(c.name, dir, 'library', status(c.productFiles))),
  })
}
for (const c of [...inv.globals, ...inv.extraGlobals]) {
  const third = /3rd-party/.test(c.file)
  const fileNorm = third ? null : norm(path.join(ROOT, c.file))
  const sb = findStory(c.name, fileNorm, true)
  const files = c.productFiles + (c.importedDirectly || 0)
  rows.push({
    name: c.name, layer: 'global', file: c.file, uses: usage[c.name]?.uses ?? c.productUses, files,
    status: status(files), inStorybook: !!sb, storyId: sb?.storyId || null, storyTitle: sb?.title || null,
    thirdParty: third || undefined,
    ...pickMap(classify(c.name, c.file, 'global', status(files))),
  })
}
// Tags the product uses but never defines (no component registered under the
// name; only src/tests/setup.js stubs them). They render nothing in the product.
// Stories: stories/product/not-defined/.
const known = new Set(rows.map((r) => r.name))
for (const [name, u] of Object.entries(usage)) {
  if (known.has(name) || !(u.uses > 0)) continue
  const layer = /^M[A-Z]/.test(name) ? 'library' : 'global'
  const sb = findStory(name, null, true)
  rows.push({
    name, layer, file: '(not defined: renders nothing)', uses: u.uses, files: u.files,
    status: status(u.files), notDefined: true, inStorybook: !!sb, storyId: sb?.storyId || null, storyTitle: sb?.title || null,
    ...pickMap(classify(name, '', layer, status(u.files))),
  })
}
for (const c of inv.others) {
  const layer = c.area === 'shared' ? 'shared' : c.area === 'module' ? 'module' : 'other'
  const sb = findStory(c.name, norm(path.join(ROOT, c.file)), false)
  rows.push({
    name: c.name, layer, file: c.file, uses: c.importers, files: c.importers,
    status: status(c.importers, c.testOnly), inStorybook: !!sb, storyId: sb?.storyId || null, storyTitle: sb?.title || null,
    lines: c.lines, ...pickMap(classify(c.name, c.file, layer, status(c.importers, c.testOnly))),
  })
}
function pickMap(m) {
  return { mapType: m.type, mapTarget: m.target, mapLabel: m.label, mapNote: m.note }
}

// ---------- 6. summary + write ----------
const summary = {}
for (const [k, label] of Object.entries(LAYERS)) {
  const r = rows.filter((x) => x.layer === k)
  summary[k] = {
    label, total: r.length,
    used: r.filter((x) => x.status === 'USED').length,
    rare: r.filter((x) => x.status === 'RARE').length,
    unused: r.filter((x) => x.status === 'UNUSED' || x.status === 'TESTS ONLY').length,
    inStorybook: r.filter((x) => x.inStorybook).length,
    ...Object.fromEntries(['replaced', 'built-from', 'logic-only', 'unused', 'third-party', 'data-viz', 'feature'].map((t) => [t, r.filter((x) => x.mapType === t).length])),
  }
}
const out = {
  generated: new Date().toISOString(),
  layers: LAYERS,
  summary,
  specs: specs.map((s) => ({ id: s.id, title: s.title, group: s.group })),
  rows,
}
fs.writeFileSync(path.join(STORIES, '_shared', 'catalogue.json'), JSON.stringify(out))

const csvEsc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
const head = ['layer', 'component', 'file', 'uses (tags or importing files)', 'files', 'status', 'in Storybook', 'Storybook story', 'suggested mapping', 'suggested component']
const csv = [head, ...rows.map((r) => [LAYERS[r.layer], r.name, r.file, r.uses, r.files, r.status, r.inStorybook ? 'yes' : 'no', r.storyTitle || '', r.mapType, r.mapLabel])]
fs.writeFileSync(path.join(ROOT, 'design-system-audit', 'component-catalogue.csv'), '﻿' + csv.map((r) => r.map(csvEsc).join(',')).join('\r\n'))

console.log(`catalogue: ${rows.length} components, ${specs.length} specs, story ids from ${entries ? 'running Storybook' : 'titles'}`)
for (const [k, s] of Object.entries(summary)) console.log(`  ${s.label.padEnd(26)} total ${s.total}  used ${s.used}  rare ${s.rare}  unused ${s.unused}  inSB ${s.inStorybook} | replaced ${s.replaced} built-from ${s["built-from"]} logic ${s["logic-only"]} unused ${s.unused} 3p ${s["third-party"]} viz ${s["data-viz"]} feature ${s.feature}`)
