/**
 * Component → live product screens.
 *
 *   node scripts/route-map.mjs        (npm run screens)
 *
 * 1. Routes: every module routes file (src/modules/**\/*-routes.js,
 *    src/modules/*\/routes/*.js) and src/router/routes.js is bundled with esbuild
 *    and evaluated. .vue files become { __file } stubs, everything that is not a
 *    routes / config / constants file becomes a harmless proxy, so the real route
 *    tree (spreads, template-literal prefixes, nested children) comes out exactly
 *    as the router builds it. Lazy `() => import('./views/x.vue')` components are
 *    called to get their file.
 * 2. Graph: every product .vue/.js file → the .vue files it imports (incl.
 *    defineAsyncComponent / dynamic imports) + the files of the global Floto*
 *    components whose tags it uses. Tags of tracked components (usage.json: M*,
 *    Floto*, VForm …) are recorded per file.
 * 3. Each route's view is walked (BFS); every tracked component reachable from it
 *    is used on that screen. "in" = the nearest file that writes the tag (null
 *    when the route's own view writes it).
 *
 * Writes stories/_shared/screens.json:
 *   { generated, routes: [{ path, title, module, needsRecord, open }],
 *     components: { MButton: [[routeIndex, inName|null], …] }, unreachable: [...] }
 */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import * as esbuild from 'esbuild'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const SBROOT = path.resolve(HERE, '..')
const ROOT = path.resolve(SBROOT, '..')
const PRODUCT = path.join(ROOT, 'motadata-itsm-frontend-vue3')
const SRC = path.join(PRODUCT, 'src')
const UI = path.join(ROOT, 'motadata-ui-vue3', 'src')
const OUT = path.join(SBROOT, 'stories', '_shared', 'screens.json')
const norm = (p) => path.resolve(p).replace(/\\/g, '/').toLowerCase()
const rel = (p) => path.relative(SRC, p).replace(/\\/g, '/')

const ALIASES = [
  ['@ui', UI], ['@motadata/ui', UI], ['@src', SRC], ['@state', path.join(SRC, 'state')],
  ['@utils', path.join(SRC, 'utils')], ['@modules', path.join(SRC, 'modules')],
  ['@plugins', path.join(SRC, 'plugins')], ['@composables', path.join(SRC, 'composables')],
  ['@views', path.join(SRC, 'views')], ['@components', path.join(SRC, 'components')],
  ['@router', path.join(SRC, 'router')], ['@api', path.join(SRC, 'api')], ['@i18n', path.join(SRC, 'i18n')],
  ['@assets', path.join(SRC, 'assets')], ['@styles', path.join(SRC, 'styles')], ['@static', path.join(SRC, 'static')],
  ['@mixins', path.join(SRC, 'mixins')], ['@directives', path.join(SRC, 'directives')],
  ['@filters', path.join(SRC, 'filters')], ['@services', path.join(SRC, 'services')], ['@store', path.join(SRC, 'store')],
  ['@constants', path.join(SRC, 'constants')], ['@data', path.join(SRC, 'data')], ['@editor', path.join(SRC, 'editor')],
  ['@', SRC],
]
function resolveFile(spec, fromFile) {
  let base
  if (spec.startsWith('.')) base = path.resolve(path.dirname(fromFile), spec)
  else {
    const a = ALIASES.find(([k]) => spec === k || spec.startsWith(k + '/'))
    if (!a) return null
    base = path.join(a[1], spec.slice(a[0].length))
  }
  for (const c of [base, base + '.js', base + '.vue', base + '.ts', path.join(base, 'index.js'), path.join(base, 'index.vue'), path.join(base, 'index.ts')])
    if (fs.existsSync(c) && fs.statSync(c).isFile()) return path.resolve(c)
  return null
}

function walk(dir, acc = []) {
  if (!fs.existsSync(dir)) return acc
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name === 'node_modules' || e.name.startsWith('.') || e.name === '__tests__' || e.name === 'tests' || e.name === 'e2e') continue
    const p = path.join(dir, e.name)
    if (e.isDirectory()) walk(p, acc)
    else if (/\.(vue|js|ts)$/.test(e.name) && !/\.(test|spec)\.[jt]s$/.test(e.name)) acc.push(p)
  }
  return acc
}

// ---------------------------------------------------------------- 1. routes
const isRoutesFile = (f) => /[\\/]modules[\\/].+(-routes|[\\/]routes[\\/]\w+)\.js$/.test(f) || /[\\/]router[\\/]routes\.js$/.test(f) || /-routes\.js$/.test(f)
const isRealModule = (f) =>
  isRoutesFile(f) || /[\\/]modules[\\/][^\\/]+[\\/]config\.js$/.test(f) || f.startsWith(path.join(SRC, 'constants'))

// ESM stub exporting exactly the names the importer asks for, each a harmless proxy.
const PROXY = `
const h = {
  get: (t, k) => k === Symbol.iterator ? function* () {} : k === Symbol.toPrimitive ? () => '' : k === 'then' ? undefined : P,
  apply: () => P, construct: () => P,
};
const P = new Proxy(function () {}, h);`
function stubFor(spec, importer) {
  const names = new Set()
  const t = importer && fs.existsSync(importer) ? fs.readFileSync(importer, 'utf8') : ''
  // Every `import { a, b as c } from '<spec>'` in the importer.
  for (const m of t.matchAll(/import\s*(?:\w+\s*,\s*)?\{([^}]*)\}\s*from\s*['"]([^'"]+)['"]/g)) {
    if (m[2] !== spec) continue
    for (const part of m[1].split(',')) {
      const n = part.trim().split(/\s+as\s+/)[0].trim()
      if (/^\w+$/.test(n) && n !== 'default') names.add(n)
    }
  }
  return [PROXY, 'export default P;', ...[...names].map((n) => `export const ${n} = P;`)].join('\n')
}

const stubPlugin = {
  name: 'route-stubs',
  setup(b) {
    b.onResolve({ filter: /.*/ }, (args) => {
      if (args.kind === 'entry-point') return { path: path.resolve(args.path) }
      const f = resolveFile(args.path, args.importer)
      if (f && f.endsWith('.vue')) return { path: f, namespace: 'vue' }
      if (f && isRealModule(f)) return { path: f }
      return { path: args.path, namespace: 'stub', pluginData: { importer: args.importer } }
    })
    b.onLoad({ filter: /.*/, namespace: 'vue' }, (args) => ({ contents: `export default { __file: ${JSON.stringify(args.path)} }`, loader: 'js' }))
    b.onLoad({ filter: /.*/, namespace: 'stub' }, (args) => ({ contents: stubFor(args.path, args.pluginData?.importer), loader: 'js' }))
  },
}

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'route-map-'))
const problems = []
async function evalRoutes(file) {
  const out = path.join(TMP, path.basename(file).replace(/\.js$/, '') + '-' + Math.random().toString(36).slice(2) + '.mjs')
  await esbuild.build({ entryPoints: [file], bundle: true, format: 'esm', platform: 'node', outfile: out, plugins: [stubPlugin], logLevel: 'silent', define: { 'import.meta.env': '{}' } })
  globalThis.window ??= globalThis
  const mod = await import(pathToFileURL(out).href)
  let r = mod.default
  if (typeof r === 'function') r = r({})
  return Array.isArray(r) ? r : []
}

async function viewFile(c) {
  if (!c) return null
  try {
    const str = (x) => (typeof x === 'string' ? x : null)
    if (str(c.__file)) return c.__file
    if (typeof c === 'function') { const m = await c(); return str(m?.default?.__file) || str(m?.__file) }
  } catch { /* non-literal dynamic import */ }
  return null
}

const routesFiles = walk(path.join(SRC, 'modules')).filter(isRoutesFile)
// A routes file spread into another (admin children) is not top-level.
const importedRoutes = new Set()
for (const f of routesFiles) {
  const t = fs.readFileSync(f, 'utf8')
  for (const m of t.matchAll(/from\s+['"]([^'"]+)['"]/g)) { const r = resolveFile(m[1], f); if (r && isRoutesFile(r)) importedRoutes.add(norm(r)) }
}
const notDirect = (f) => {
  const cfg = path.join(path.dirname(f).replace(/[\\/]routes$/, ''), 'config.js')
  return fs.existsSync(cfg) && /directRoutesAvailable:\s*false/.test(fs.readFileSync(cfg, 'utf8'))
}
const topFiles = routesFiles.filter((f) => !importedRoutes.has(norm(f)) && !notDirect(f))
topFiles.push(path.join(SRC, 'router', 'routes.js'))

const routes = []
const humanize = (s) => s.replace(/[-_]/g, ' ').replace(/\b\w/, (c) => c.toUpperCase())
async function addRoutes(list, parentPath, moduleName, file) {
  for (const r of list || []) {
    if (!r || typeof r !== 'object') continue
    let p = typeof r.path === 'string' ? r.path : ''
    const full = p.startsWith('/') ? p : (parentPath.replace(/\/$/, '') + '/' + p).replace(/\/+/g, '/')
    const mod = r.meta?.moduleName && typeof r.meta.moduleName === 'string' ? r.meta.moduleName : moduleName
    const views = []
    const v = await viewFile(r.component)
    if (v) views.push(v)
    if (r.components && typeof r.components === 'object') for (const c of Object.values(r.components)) { const x = await viewFile(c); if (x) views.push(x) }
    const clean = full.length > 1 ? full.replace(/\/+$/, '') : full
    if (views.length && !r.redirect) routes.push({ path: clean === '' ? '/' : clean, name: typeof r.name === 'string' ? r.name : '', module: mod || '', views, file: rel(file) })
    if (Array.isArray(r.children)) await addRoutes(r.children, full, mod, file)
  }
}
for (const f of topFiles) {
  try {
    const list = await evalRoutes(f)
    if (!list.length) problems.push(`${rel(f)}: no routes evaluated`)
    const moduleName = path.relative(path.join(SRC, 'modules'), f).split(/[\\/]/)[0]
    await addRoutes(list, '', f.includes(`${path.sep}router${path.sep}`) ? '' : moduleName, f)
  } catch (e) {
    problems.push(`${rel(f)}: ${e.message.split('\n')[0]}`)
  }
}
fs.rmSync(TMP, { recursive: true, force: true })

// Same path (a layout route and its '' child): one screen with both views; the child's name wins.
const byPath = new Map()
for (const r of routes) {
  const cur = byPath.get(r.path)
  if (!cur) byPath.set(r.path, { ...r, views: [...r.views] })
  else { cur.views.push(...r.views.filter((v) => !cur.views.includes(v))); if (r.name) cur.name = r.name }
}
const allRoutes = [...byPath.values()]

// ---------------------------------------------------------------- 2. graph
const usage = JSON.parse(fs.readFileSync(path.join(SBROOT, 'stories', '_shared', 'usage.json'), 'utf8')).components
const tracked = new Set(Object.keys(usage))
const files = walk(SRC)
const text = new Map(files.map((f) => [norm(f), fs.readFileSync(f, 'utf8')]))
const pascal = (s) => s.replace(/(^|[-_])(\w)/g, (_, __, c) => c.toUpperCase())

// Global Floto* components (src/components/_base-*.vue, same rule as the inventory).
const globalFile = new Map() // name → norm file
for (const f of files.filter((f) => /[\\/]_base-[^\\/]+\.vue$/.test(f))) {
  const t = text.get(norm(f))
  const names = [...t.matchAll(/\bname:\s*['"](\w+)['"]/g)].map((m) => m[1])
  const own = names.find((n) => /^(Floto|M[A-Z])/.test(n)) || names[names.length - 1]
  globalFile.set(own || 'Floto' + pascal(path.basename(f, '.vue').replace(/^_base-/, '')), norm(f))
}
if (fs.existsSync(path.join(SRC, 'editor', 'rich-editor.vue'))) globalFile.set('FlotoRichEditor', norm(path.join(SRC, 'editor', 'rich-editor.vue')))

const SPEC_RE = /(?:from\s*|import\s*\(\s*(?:\/\*[\s\S]*?\*\/\s*)?|import\s+)['"`]([^'"`]+)['"`]/g
const TAG_RE = /<([A-Za-z][\w-]*)/g
const edges = new Map() // file → Set(files)
const tagsIn = new Map() // file → Set(tracked names)

// ---- the product's English text strings, so previews show the real message instead of a key.
// The product loads them from its server (public endpoint); the last copy is kept in scripts/locale-en.json.
const LOCALE_FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), 'locale-en.json')
let LOCALE = {}
try {
  const base = process.env.PRODUCT_URL || 'http://localhost:3001'
  // module text (auth-module, asset-module …): every *-module name the product code asks for
  const mods = [...new Set([...files].flatMap((f) => [...(text.get(norm(f)) || '').matchAll(/['"]([a-z0-9-]+-module)['"]/g)].map((m) => m[1])))]
    .filter((m) => !/^(test|mock|x|some-other|not-a|failing|unknown|fallback|target)-module$/.test(m))
  const get = async (list) => {
    const r = await fetch(`${base}/api/public/frontend/lang/data/en`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(list), signal: AbortSignal.timeout(15000) })
    return r.ok ? r.json() : null
  }
  const shared = await get([])
  if (shared) {
    for (const [k, v] of Object.entries(shared)) if (typeof v === 'string') LOCALE[k] = v
    // module sections come nested ({ 'auth-module': { … } }); the server answers 500 for names it does not know
    let ok = 0
    for (const m of mods) {
      const raw = await get([m]).catch(() => null)
      const sec = raw?.[m]
      if (!sec || typeof sec !== 'object') continue
      ok++
      for (const [k2, v2] of Object.entries(sec)) if (typeof v2 === 'string') LOCALE[k2] ??= v2
    }
    console.log(`text strings: shared + ${ok} of ${mods.length} modules`)
    fs.writeFileSync(LOCALE_FILE, JSON.stringify(LOCALE))
  } else console.log('text strings: product did not answer')
} catch (e) { console.log(`text strings: product not reachable (${e.message}), using the last copy`) }
if (!Object.keys(LOCALE).length && fs.existsSync(LOCALE_FILE)) LOCALE = JSON.parse(fs.readFileSync(LOCALE_FILE, 'utf8'))
console.log(`text strings: ${Object.keys(LOCALE).length}`)
const escHtml = (x) => x.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
/** t('key', { a: …, b: 'x' }) / tc('key', n) / $t('key') → the English text; unknown placeholders stay as {name}. */
function translate(expr) {
  const m = expr.match(/^\s*(?:\$|__)?(tc?)\(\s*['"]([\w.-]+)['"]\s*(?:,([\s\S]*))?\)\s*$/)
  if (!m) return undefined
  let txt = LOCALE[m[2]] ?? LOCALE[m[2].split('.').pop()]
  if (typeof txt !== 'string') return humanize(m[2].split('.').pop())
  for (let i = 0; i < 3 && /@:[\w.-]+/.test(txt); i++) txt = txt.replace(/@:([\w.-]+)/g, (_, k) => LOCALE[k] ?? k)
  if (txt.includes(' | ')) { const parts = txt.split(' | '); txt = m[1] === 'tc' ? parts[parts.length - 1] : parts[0] }
  const args = m[3] || ''
  return txt.replace(/\{(\w+)\}/g, (all, name) => {
    const a = args.match(new RegExp(`\\b${name}\\s*:\\s*('([^']*)'|\\$?tc?\\(\\s*'([\\w.-]+)'[^)]*\\))`))
    if (a) return a[2] ?? translate(a[1]) ?? all
    return all
  })
}
const PH = (x) => x.replace(/\{(\w+)\}/g, '<i class="ls-ph" title="Filled in by the screen">$1</i>')
/** Inner markup kept for the preview: plain HTML tags with class/style only, product components unwrapped, text translated. */
function innerHtml(inner) {
  let x = inner.replace(/<!--[\s\S]*?-->/g, '').replace(/<template\b[^>]*>|<\/template>/g, '')
  x = x.replace(/<(?:MIcon|m-icon|FlotoIcon)\b[^>]*?\/?>(?:\s*<\/(?:MIcon|m-icon|FlotoIcon)>)?/g, '')
  const parts = []
  let last = 0
  for (const m of x.matchAll(/\{\{([\s\S]*?)\}\}|<(\/?)([A-Za-z][\w-]*)((?:[^>"']|"[^"]*"|'[^']*')*?)(\/?)>/g)) {
    parts.push(escHtml(x.slice(last, m.index).replace(/\s+/g, ' ')))
    last = m.index + m[0].length
    if (m[1] !== undefined) {
      const t = translate(m[1])
      if (t !== undefined) { parts.push(PH(escHtml(t))); continue }
      // data from the screen: show what it is (errorMessage → "error message") as a marked placeholder
      const v = m[1].trim().match(/^[\w$.?]+$/) ? m[1].trim().split(/[.?]+/).filter(Boolean).pop() : ''
      const hint = v === 'length' ? 'count' : v && !/^(value|item|x|v|i|e|data)$/.test(v) ? v.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[_-]/g, ' ').toLowerCase() : 'text from the screen'
      parts.push(`<i class="ls-ph" title="Filled in by the screen">${escHtml(hint)}</i>`)
      continue
    }
    const tag = m[3].toLowerCase()
    if (!/^(span|b|strong|i|em|a|div|p|br|u|small)$/.test(tag)) continue // product component: keep its content only
    if (m[2]) { parts.push(`</${tag}>`); continue }
    const cls = (m[4].match(/\sclass="([^"]*)"/) || [])[1]
    const sty = (m[4].match(/\sstyle="([^"]*)"/) || [])[1]
    parts.push(`<${tag}${cls ? ` class="${escHtml(cls)}"` : ''}${sty ? ` style="${escHtml(sty)}"` : ''}${m[5] || tag === 'br' ? ' /' : ''}>`)
  }
  parts.push(escHtml(x.slice(last).replace(/\s+/g, ' ')))
  return parts.join('').replace(/\s+/g, ' ').trim()
}

// ---- how each tag is written: static props, label and icon, for the "Used as" preview column.
const sigList = {} // name → [{ a: attrs, t: label, i: icon, n: uses }]
const sigIndex = {} // name → Map(key → index)
const sigsIn = new Map() // file → Map(name → Set(sig index))
const DROP_ATTR = /^(v-|@|#|ref$|key$|id$|style$|data-|aria-|tabindex$|test-id$|data-test)/
const literal = (v) => {
  const x = v.trim()
  if (x === 'true' || x === 'false') return x === 'true'
  if (/^-?\d+(\.\d+)?$/.test(x)) return Number(x)
  const m = x.match(/^'([^']*)'$/) || x.match(/^`([^`$]*)`$/)
  return m ? m[1] : undefined
}
const camel = (k) => k.replace(/-(\w)/g, (_, c) => c.toUpperCase())
function parseTag(name, attrsText, inner) {
  const a = {}
  for (const m of attrsText.matchAll(/([:@#]?[\w.:-]+)(?:\s*=\s*("[^"]*"|'[^']*'))?/g)) {
    let k = m[1]
    const raw = m[2] ? m[2].slice(1, -1) : undefined
    if (k.startsWith('v-bind:')) k = ':' + k.slice(7)
    const bound = k.startsWith(':')
    const key = bound ? k.slice(1) : k
    if (DROP_ATTR.test(k) || DROP_ATTR.test(key) || /^on[A-Z]/.test(key)) continue
    if (bound) { let v = literal(raw ?? ''); if (v === undefined) v = translate(raw ?? ''); a[camel(key)] = v === undefined ? '…' : v }
    else a[camel(key)] = raw === undefined ? true : raw
  }
  let t, i, x
  if (inner != null) {
    const ic = inner.match(/<(?:MIcon|m-icon|FlotoIcon)\b[^>]*?\s:?name="'?([\w-]+)'?"/)
    if (ic) i = ic[1]
    const html = innerHtml(inner)
    const txt = html.replace(/<[^>]*>/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim()
    if (txt && txt.length <= 200) {
      t = txt
      if (/<[a-z]/.test(html)) x = html
    }
  }
  return x ? { a, t, i, x } : { a, t, i }
}
function collectSigs(f, body) {
  const map = new Map()
  for (const m of body.matchAll(/<([A-Za-z][\w-]*)((?:[^>"']|"[^"]*"|'[^']*')*?)(\/?)>/g)) {
    const name = m[1].includes('-') || /^[a-z]/.test(m[1]) ? pascal(m[1]) : m[1]
    if (!tracked.has(name)) continue
    let inner = null
    if (!m[3]) {
      const close = body.indexOf(`</${m[1]}`, m.index + m[0].length)
      if (close > 0 && close - (m.index + m[0].length) < 2500) inner = body.slice(m.index + m[0].length, close)
    }
    const sig = parseTag(name, m[2], inner)
    // when it shows: its own v-if, or the v-if of the nearest wrapper just above it
    const own = m[2].match(/\sv-(?:if|show)="([^"]*)"/)
    const before = body.slice(Math.max(0, m.index - 260), m.index)
    const wrap = [...before.matchAll(/\sv-(?:if|show|else-if)="([^"]*)"/g)].pop()
    const cond = own ? own[1] : wrap && !/<\/\w/.test(before.slice(wrap.index)) ? wrap[1] : ''
    if (cond) sig.w = cond.replace(/\s+/g, ' ').trim().slice(0, 120)
    const key = JSON.stringify(sig)
    sigList[name] ??= []; sigIndex[name] ??= new Map()
    let idx = sigIndex[name].get(key)
    if (idx === undefined) { idx = sigList[name].push({ ...sig, n: 0 }) - 1; sigIndex[name].set(key, idx) }
    sigList[name][idx].n++
    if (!map.has(name)) map.set(name, new Set())
    map.get(name).add(idx)
  }
  sigsIn.set(norm(f), map)
}
for (const f of files) {
  const n = norm(f)
  const t = text.get(n)
  const out = new Set()
  for (const m of t.matchAll(SPEC_RE)) {
    const r = resolveFile(m[1], f)
    if (!r) continue
    const rn = norm(r)
    // Follow components, and .js files that pull in components (barrels, async registries).
    if (r.endsWith('.vue') || (r.endsWith('.js') && /\.vue['"]/.test(text.get(rn) || '') && !/[\\/](state|api|router)[\\/]/.test(r))) out.add(rn)
  }
  const tags = new Set()
  if (f.endsWith('.vue') || /h\(|template:/.test(t)) {
    const body = f.endsWith('.vue') ? t.replace(/<style[\s\S]*?<\/style>/g, '') : t
    if (f.endsWith('.vue')) collectSigs(f, (body.match(/<template[\s\S]*<\/template>/) || [''])[0])
    for (const m of body.matchAll(TAG_RE)) {
      const name = m[1].includes('-') || /^[a-z]/.test(m[1]) ? pascal(m[1]) : m[1]
      if (tracked.has(name)) tags.add(name)
      const gf = globalFile.get(name)
      if (gf && gf !== n) out.add(gf)
    }
  }
  edges.set(n, out)
  tagsIn.set(n, tags)
}
const nameOf = (n) => {
  for (const [k, v] of globalFile) if (v === n) return k
  const t = text.get(n) || ''
  const own = (t.match(/defineOptions\(\s*\{\s*name:\s*['"](\w+)['"]/) || t.match(/\bname:\s*['"]([A-Z][\w-]*)['"]/) || [])[1]
  return own || pascal(path.basename(n).replace(/\.(vue|js)$/, ''))
}

// ---------------------------------------------------------------- 3. screens
const comp = {} // name → Map(routeIndex → inName|null)
// Keep the nearest occurrence per screen: depth 0 = the route's own view writes the tag.
const add = (name, ri, inName, depth, file) => {
  comp[name] ??= new Map()
  const cur = comp[name].get(ri)
  const s = [...(sigsIn.get(file)?.get(name) || [])]
  if (cur === undefined || depth < cur[1]) comp[name].set(ri, [inName, depth, new Set(s)])
  else if (depth === cur[1]) for (const x of s) cur[2].add(x)
}
allRoutes.forEach((r, ri) => {
  const start = r.views.map(norm).filter((v) => edges.has(v))
  const dist = new Map(start.map((v) => [v, 0]))
  const q = [...start]
  while (q.length) {
    const cur = q.shift()
    for (const t of tagsIn.get(cur) || []) add(t, ri, dist.get(cur) === 0 ? null : nameOf(cur), dist.get(cur), cur)
    for (const nx of edges.get(cur) || []) if (!dist.has(nx)) { dist.set(nx, dist.get(cur) + 1); q.push(nx) }
  }
})

// Layout shells (header, sidebar…) are on every page of that layout.
const LAYOUTS = [
  ['views/layouts/main.vue', 'App shell: technician layout (header, sidebar, every page)', '/dashboard'],
  ['views/layouts/support-portal-layout.vue', 'App shell: support portal layout (every portal page)', '/support-portal/home'],
  ['views/layouts/login-layout.vue', 'App shell: login layout', '/login'],
]
for (const [file, title, p] of LAYOUTS) {
  const n = norm(path.join(SRC, file))
  if (!edges.has(n)) continue
  const ri = allRoutes.push({ path: allRoutes.some((r) => r.path === p) ? p : '/', name: '', module: 'app', views: [n], title, file }) - 1
  const dist = new Map([[n, 0]]), q = [n]
  while (q.length) {
    const cur = q.shift()
    for (const t of tagsIn.get(cur) || []) add(t, ri, dist.get(cur) === 0 ? null : nameOf(cur), dist.get(cur), cur)
    for (const nx of edges.get(cur) || []) if (!dist.has(nx)) { dist.set(nx, dist.get(cur) + 1); q.push(nx) }
  }
}

// Titles, record routes, parent list to open first.
const freePaths = new Set(allRoutes.filter((r) => !r.path.includes(':')).map((r) => r.path))
// The screen's resource as the product names it ("Requests", "Knowledge"), for messages like "{resource} … failed".
function resourceName(p, mod) {
  const segs = p.split('/').filter((x) => x && !x.startsWith(':') && !/^(admin|support-portal)$/.test(x)).reverse()
  for (const sg of [...segs, mod || '']) {
    const base = sg.replace(/-(list|detail|view|create|edit|management)$/g, '').replace(/-/g, '_')
    for (const k of [base, base.replace(/s$/, ''), base.split('_').pop()]) {
      const v = LOCALE[k]
      if (typeof v === 'string' && v.length < 40) return v.includes(' | ') ? v.split(' | ').pop() : v
    }
  }
  return humanize((segs[0] || mod || 'items').replace(/-/g, ' '))
}
const out = allRoutes.map((r) => {
  const segs = (r.name || '').split('.').filter((s) => s && s !== 'admin')
  const fromPath = r.path.split('/').filter((x) => x && !x.startsWith(':')).map(humanize).join(' › ') || 'Home'
  const title = r.title || (segs.length ? segs.map(humanize).join(' › ') : fromPath)
  const needsRecord = r.path.includes(':')
  let open = null
  if (needsRecord) {
    const parts = r.path.split('/')
    for (let i = parts.findIndex((s) => s.startsWith(':')); i > 0; i--) { const p = parts.slice(0, i).join('/'); if (p && freePaths.has(p)) { open = p; break } }
  }
  return { path: r.path, title, module: r.module || 'other', needsRecord, open, res: resourceName(r.path, r.module) }
})
const components = {}
for (const [name, m] of Object.entries(comp)) components[name] = [...m.entries()].map(([ri, [inName, d, sg]]) => [ri, inName, d, [...sg].sort((x, y) => sigList[name][y].n - sigList[name][x].n).slice(0, 6)]).sort((a, b) => a[2] - b[2] || a[0] - b[0])
// Used in the code, but only in files no route reaches (e.g. workflow action nodes nothing imports).
const unreachable = [...tracked].filter((n) => !components[n] && (usage[n]?.uses || usage[n]?.count || 0) > 0)
  .map((n) => ({ name: n, files: files.filter((f) => tagsIn.get(norm(f))?.has(n)).map(rel) }))
const unused = [...tracked].filter((n) => !components[n] && !(usage[n]?.uses || usage[n]?.count || 0))

fs.writeFileSync(OUT, JSON.stringify({ generated: new Date().toISOString().slice(0, 10), routes: out, components, variants: Object.fromEntries(Object.keys(components).map((n) => [n, sigList[n] || []])), unreachable }) + '\n')

const withScreens = Object.keys(components).filter((n) => tracked.has(n)).length
console.log(`routes files: ${routesFiles.length} (top-level ${topFiles.length}); screens: ${out.length} (${out.filter((r) => r.needsRecord).length} need a record)`)
console.log(`tracked components: ${tracked.size}; with ≥1 screen: ${withScreens}; used but no screen found: ${unreachable.length}; unused (0 uses): ${unused.length}`)
if (unreachable.length) console.log('used but no screen:', unreachable.map((u) => `${u.name} (${u.files.join(', ')})`).join('; '))
if (problems.length) console.log('route problems:\n  ' + problems.join('\n  '))
console.log('wrote', path.relative(SBROOT, OUT))
