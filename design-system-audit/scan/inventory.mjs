// Component inventory: declared vs used (product) vs covered (Storybook).
import fs from 'node:fs'
import path from 'node:path'

const ROOT = process.argv[2]
const OUT = process.argv[3]
const PRODUCT = path.join(ROOT, 'motadata-itsm-frontend-vue3')
const SRC = path.join(PRODUCT, 'src')
const UI = path.join(ROOT, 'motadata-ui-vue3', 'src')
const SB = path.join(ROOT, 'storybook', 'stories')
const norm = (p) => path.resolve(p).replace(/\\/g, '/').toLowerCase()
const rel = (p) => path.relative(ROOT, p).replace(/\\/g, '/')

function walk(dir, acc = []) {
  if (!fs.existsSync(dir)) return acc
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name === 'node_modules' || e.name.startsWith('.')) continue
    const p = path.join(dir, e.name)
    if (e.isDirectory()) walk(p, acc)
    else if (/\.(vue|js|jsx|ts|tsx|mjs|mdx)$/.test(e.name)) acc.push(p)
  }
  return acc
}
const isTest = (p) => /[\\/](__tests__|tests)[\\/]|\.(test|spec)\.[jt]sx?$/.test(p)

const ALIASES = [
  ['@ui', UI], ['@motadata/ui', UI], ['@src', SRC], ['@state', path.join(SRC, 'state')],
  ['@utils', path.join(SRC, 'utils')], ['@modules', path.join(SRC, 'modules')],
  ['@plugins', path.join(SRC, 'plugins')], ['@composables', path.join(SRC, 'composables')],
  ['@views', path.join(SRC, 'views')], ['@components', path.join(SRC, 'components')],
  ['@router', path.join(SRC, 'router')], ['@api', path.join(SRC, 'api')], ['@i18n', path.join(SRC, 'i18n')],
  ['@assets', path.join(SRC, 'assets')], ['@styles', path.join(SRC, 'styles')], ['@static', path.join(SRC, 'static')],
  ['@mixins', path.join(SRC, 'mixins')], ['@directives', path.join(SRC, 'directives')],
  ['@filters', path.join(SRC, 'filters')], ['@services', path.join(SRC, 'services')], ['@store', path.join(SRC, 'store')],
  ['@', SRC],
]
function resolveSpec(spec, fromFile) {
  let base
  if (spec.startsWith('.')) base = path.resolve(path.dirname(fromFile), spec)
  else {
    const a = ALIASES.find(([k]) => spec === k || spec.startsWith(k + '/'))
    if (!a) return null
    base = path.join(a[1], spec.slice(a[0].length))
  }
  for (const c of [base, base + '.vue', base + '.js', base + '.ts', path.join(base, 'index.js'), path.join(base, 'index.vue'), path.join(base, 'index.ts')])
    if (fs.existsSync(c) && fs.statSync(c).isFile()) return norm(c)
  return null
}
const SPEC_RE = /(?:from\s*|import\s*\(\s*(?:\/\*[\s\S]*?\*\/\s*)?|require\s*\(\s*|import\s+)['"`]([^'"`]+)['"`]/g
function importsOf(file, text) {
  const out = new Set()
  for (const m of text.matchAll(SPEC_RE)) { const r = resolveSpec(m[1], file); if (r) out.add(r) }
  return out
}
const kebab = (s) => s.replace(/([a-z0-9])([A-Z])/g, '$1-$2').replace(/([A-Z])([A-Z][a-z])/g, '$1-$2').toLowerCase()
const tagRe = (name) => new RegExp(`<(?:${name}|${kebab(name)})(?=[\\s/>])`, 'g')

// ---------- load files ----------
const productFiles = walk(SRC).map((f) => ({ f, n: norm(f), test: isTest(f), text: fs.readFileSync(f, 'utf8') }))
const uiFiles = walk(UI).map((f) => ({ f, n: norm(f), test: isTest(f), text: fs.readFileSync(f, 'utf8') }))
const sbFiles = walk(SB).map((f) => ({ f, n: norm(f), text: fs.readFileSync(f, 'utf8') }))
const appProd = productFiles.filter((x) => !x.test)

// import graph (product app code only; tests tracked separately)
const importers = new Map() // target -> Set(source)
const testImporters = new Map()
for (const x of productFiles) for (const t of importsOf(x.f, x.text)) {
  const m = x.test ? testImporters : importers
  if (!m.has(t)) m.set(t, new Set()); m.get(t).add(x.n)
}
const sbImports = new Set()
for (const x of sbFiles) for (const t of importsOf(x.f, x.text)) sbImports.add(t)
const sbText = sbFiles.map((x) => x.text).join('\n')

const countTag = (files, name) => {
  const re = tagRe(name); let uses = 0, files_ = 0
  for (const x of files) { const k = (x.text.match(re) || []).length; if (k) { uses += k; files_++ } }
  return { uses, files: files_ }
}

// ---------- A. UI library (M*) ----------
const uiIndex = fs.readFileSync(path.join(UI, 'components', 'index.js'), 'utf8')
const exportBlock = uiIndex.slice(uiIndex.indexOf('export {'))
const mNames = [...exportBlock.matchAll(/\b(M[A-Z]\w+)\b/g)].map((m) => m[1]).filter((n) => !/Library$/.test(n))
const folderOf = {}
for (const m of uiIndex.matchAll(/import\s+(?:\{([^}]+)\}|(\w+))(?:\s*,\s*\{[^}]*\})?\s+from\s+'\.\/(\w+)'/g)) {
  const names = (m[1] || m[2]).split(',').map((s) => s.trim()).filter(Boolean)
  for (const n of names) folderOf[n] = m[3]
}
const uiLib = [...new Set(mNames)].map((name) => {
  const prod = countTag(appProd, name)
  const importedByName = appProd.filter((x) => new RegExp(`\\b${name}\\b`).test(x.text) && /from\s+['"]@(ui|motadata\/ui)/.test(x.text)).length
  const internal = countTag(uiFiles.filter((x) => !x.n.includes(`/components/${(folderOf[name] || '').toLowerCase()}/`)), name)
  const sbTag = tagRe(name).test(sbText) || new RegExp(`\\b${name}\\b`).test(sbText)
  return { name, folder: folderOf[name], productUses: prod.uses, productFiles: prod.files, importedByName, internalUses: internal.uses, storybook: sbTag }
})

// ---------- B. Global Floto* base components ----------
const baseFiles = productFiles.filter((x) => /[\\/]_base-[^\\/]+\.vue$/.test(x.f))
const pascal = (s) => s.replace(/(^|[-_])(\w)/g, (_, __, c) => c.toUpperCase())
const globals = baseFiles.map((x) => {
  // A file can define inner helper components; prefer a Floto*/M* name, else the last name: (the default export).
  const names = [...x.text.matchAll(/\bname:\s*['"](\w+)['"]/g)].map((m) => m[1])
  const own = names.find((n) => /^(Floto|M[A-Z])/.test(n)) || names[names.length - 1]
  const name = own || 'Floto' + pascal(path.basename(x.f, '.vue').replace(/^_base-/, ''))
  const prod = countTag(appProd.filter((y) => y.n !== x.n), name)
  const imp = importers.get(x.n)?.size || 0
  const sb = tagRe(name).test(sbText) || sbImports.has(x.n)
  return { name, file: rel(x.f), productUses: prod.uses, productFiles: prod.files, importedDirectly: imp, storybook: sb }
})
// extra globals
const extraGlobals = [
  { name: 'FlotoRichEditor', file: 'motadata-itsm-frontend-vue3/src/editor/rich-editor.vue' },
  ...['VForm', 'VField', 'VErrorMessage', 'RecycleScroller', 'DynamicScroller', 'DynamicScrollerItem'].map((name) => ({ name, file: 'src/plugins.js (3rd-party)' })),
].map((g) => { const p = countTag(appProd, g.name); return { ...g, productUses: p.uses, productFiles: p.files, importedDirectly: 0, storybook: tagRe(g.name).test(sbText) } })

// ---------- C/D. All other .vue components ----------
const globalNames = new Set(globals.map((g) => g.name))
const vueComps = appProd.filter((x) => x.f.endsWith('.vue') && !/[\\/]_base-/.test(x.f))
const area = (f) => {
  const r = path.relative(SRC, f).replace(/\\/g, '/')
  if (r.startsWith('components/')) return 'shared'
  if (r.startsWith('modules/')) return 'module'
  if (r.startsWith('views/')) return 'view'
  return 'other'
}
const routerText = appProd.filter((x) => /[\\/](router|routes?)[\\/]|routes?\.js$/.test(x.f)).map((x) => x.text).join('\n')
const others = vueComps.map((x) => {
  const imp = importers.get(x.n)
  const importerCount = imp ? [...imp].filter((s) => s !== x.n).length : 0
  const own = (x.text.match(/defineOptions\(\s*\{\s*name:\s*['"](\w+)['"]/) || x.text.match(/\bname:\s*['"]([A-Z]\w+)['"]/) || [])[1]
  return {
    file: rel(x.f), area: area(x.f), name: own || pascal(path.basename(x.f, '.vue')),
    importers: importerCount, testOnly: !importerCount && testImporters.has(x.n),
    storybook: sbImports.has(x.n), lines: x.text.split('\n').length,
  }
})

// ---------- Buttons ----------
const variantCount = {}, sizeCount = {}
for (const x of appProd) for (const m of x.text.matchAll(/<(?:MButton|m-button)\b([^>]*)>/gs)) {
  const v = (m[1].match(/\s(?::)?variant="([^"]+)"/) || [])[1] || '(default: primary)'
  const s = (m[1].match(/\s(?::)?size="([^"]+)"/) || [])[1] || '(default)'
  variantCount[v] = (variantCount[v] || 0) + 1; sizeCount[s] = (sizeCount[s] || 0) + 1
}
const raw = {
  nativeButton: countTag(appProd.filter((x) => x.f.endsWith('.vue')), 'button'),
  aButton: countTag(appProd, 'a-button'),
  AButton: countTag(appProd, 'AButton'),
  antImportFiles: appProd.filter((x) => /from\s+['"]ant-design-vue['"]/.test(x.text)).length,
  antTagFiles: appProd.filter((x) => /<a-[a-z]/.test(x.text)).length,
}
const antTags = {}
for (const x of appProd) for (const m of x.text.matchAll(/<(a-[a-z-]+)/g)) antTags[m[1]] = (antTags[m[1]] || 0) + 1
const buttonFiles = others.filter((o) => /button|btn/i.test(o.file)).concat(globals.filter((g) => /button|btn/i.test(g.file)).map((g) => ({ file: g.file, name: g.name, importers: g.productFiles + g.importedDirectly, storybook: g.storybook, area: 'global' })))

// ---------- storybook titles ----------
const sbTitles = sbFiles.map((x) => (x.text.match(/title:\s*['"]([^'"]+)['"]/) || x.text.match(/<Meta\s+title=["']([^"']+)/) || [])[1]).filter(Boolean)

const totals = {
  productVueFiles: appProd.filter((x) => x.f.endsWith('.vue')).length,
  storyFiles: sbFiles.length,
}
fs.writeFileSync(OUT, JSON.stringify({ totals, uiLib, globals, extraGlobals, others, variantCount, sizeCount, raw, antTags, buttonFiles, sbTitles }, null, 1))
console.log('ok', totals, 'ui', uiLib.length, 'globals', globals.length, 'others', others.length)
