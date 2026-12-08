/**
 * Colour audit of the frontend → stories/_shared/colours.json
 *
 *   node scripts/colour-scan.mjs
 *
 * Scans motadata-itsm-frontend-vue3/src and motadata-ui-vue3/src
 * (.less .css .scss .vue .js .ts; no node_modules, tests or minified/vendored
 * files) and collects:
 *   a. every colour literal (#hex, rgb[a](), hsl[a](), named CSS colours in
 *      colour declarations), normalised to lowercase hex (+alpha), with the
 *      context it appears in: a token definition (CSS custom property or Less
 *      variable) or hard-coded (CSS rule, template / inline style, JS);
 *   b. every CSS custom property: light value, dark value (the product's dark
 *      theme is body[data-theme='dark-theme']), references, unused / undefined;
 *   c. colour-related component props from usage.json;
 *   d. the nearest Suggested colour role for every literal and colour token
 *      (CIEDE2000 on light-theme values; translucent colours are composited on
 *      white first): exact (ΔE < 1), near (ΔE < 5) or off-palette.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const SB = path.resolve(here, '..')
const ROOT = path.resolve(SB, '..')
const SOURCES = [
  ['product', path.join(ROOT, 'motadata-itsm-frontend-vue3', 'src')],
  ['ui', path.join(ROOT, 'motadata-ui-vue3', 'src')],
]
const OUT = path.join(SB, 'stories', '_shared', 'colours.json')
const MAX_BYTES = 200 * 1024
const rel = (p) => path.relative(ROOT, p).replace(/\\/g, '/')

// ---------------------------------------------------------------- files
const skipped = []
function walk(dir, acc = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) {
      if (e.name === 'node_modules' || e.name === '__tests__' || e.name === 'tests' || e.name === '__mocks__' || e.name.startsWith('.')) continue
      walk(p, acc)
    } else if (/\.(less|css|scss|vue|js|ts)$/.test(e.name)) {
      if (/\.(test|spec)\.[jt]s$|\.d\.ts$/.test(e.name)) continue
      const size = fs.statSync(p).size
      if (/\.min\.(js|css)$/.test(e.name) || size > MAX_BYTES) {
        skipped.push({ file: rel(p), kb: Math.round(size / 1024), reason: size > MAX_BYTES ? 'over 200 KB (vendored / generated)' : 'minified' })
        continue
      }
      acc.push(p)
    }
  }
  return acc
}

// ---------------------------------------------------------------- colour maths
const NAMED = {
  white: '#ffffff', black: '#000000', red: '#ff0000', green: '#008000', blue: '#0000ff', yellow: '#ffff00',
  orange: '#ffa500', purple: '#800080', gray: '#808080', grey: '#808080', silver: '#c0c0c0', navy: '#000080',
  teal: '#008080', maroon: '#800000', olive: '#808000', lime: '#00ff00', aqua: '#00ffff', fuchsia: '#ff00ff',
  pink: '#ffc0cb', brown: '#a52a2a', gold: '#ffd700', cyan: '#00ffff', magenta: '#ff00ff', violet: '#ee82ee',
  indigo: '#4b0082', lightgray: '#d3d3d3', lightgrey: '#d3d3d3', darkgray: '#a9a9a9', darkgrey: '#a9a9a9',
  whitesmoke: '#f5f5f5', gainsboro: '#dcdcdc', dimgray: '#696969', dimgrey: '#696969', lightblue: '#add8e6',
  darkblue: '#00008b', darkred: '#8b0000', darkgreen: '#006400', lightgreen: '#90ee90', tomato: '#ff6347',
  coral: '#ff7f50', crimson: '#dc143c', salmon: '#fa8072', khaki: '#f0e68c', beige: '#f5f5dc', ivory: '#fffff0',
  lavender: '#e6e6fa', skyblue: '#87ceeb', steelblue: '#4682b4', royalblue: '#4169e1', dodgerblue: '#1e90ff',
  slategray: '#708090', slategrey: '#708090', orangered: '#ff4500', goldenrod: '#daa520', firebrick: '#b22222',
  seagreen: '#2e8b57', limegreen: '#32cd32', forestgreen: '#228b22', chocolate: '#d2691e', tan: '#d2b48c',
  aliceblue: '#f0f8ff', ghostwhite: '#f8f8ff', snow: '#fffafa', mintcream: '#f5fffa', azure: '#f0ffff',
  hotpink: '#ff69b4', deeppink: '#ff1493', darkorange: '#ff8c00', yellowgreen: '#9acd32', turquoise: '#40e0d0',
}
const clamp = (v, a = 0, b = 255) => Math.min(b, Math.max(a, v))
const hex2 = (n) => Math.round(clamp(n)).toString(16).padStart(2, '0')
function hexToRgba(hex) {
  let h = hex.slice(1).toLowerCase()
  if (h.length === 3 || h.length === 4) h = [...h].map((c) => c + c).join('')
  const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16)
  const a = h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1
  return [r, g, b, a]
}
const rgbaToKey = ([r, g, b, a]) => '#' + hex2(r) + hex2(g) + hex2(b) + (a < 1 ? hex2(a * 255) : '')
function hslToRgb(h, s, l) {
  h = ((h % 360) + 360) % 360; s /= 100; l /= 100
  const k = (n) => (n + h / 30) % 12
  const a = s * Math.min(l, 1 - l)
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))
  return [f(0) * 255, f(8) * 255, f(4) * 255]
}
/** Parse one colour string → [r,g,b,a] or null. */
function parseColour(str) {
  if (!str) return null
  const s = str.trim().toLowerCase()
  if (/^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/.test(s)) return hexToRgba(s)
  if (NAMED[s]) return hexToRgba(NAMED[s])
  const m = s.match(/^(rgba?|hsla?)\(\s*([^)]*)\)$/)
  if (!m) return null
  if (/var\(|@|\$|calc/.test(m[2])) return null
  const parts = m[2].split(/[\s,/]+/).filter(Boolean)
  if (parts.length < 3) return null
  const num = (p, scale) => (p.endsWith('%') ? (parseFloat(p) / 100) * scale : parseFloat(p))
  let a = parts[3] !== undefined ? num(parts[3], 1) : 1
  if (Number.isNaN(a)) return null
  if (m[1].startsWith('rgb')) {
    const [r, g, b] = parts.slice(0, 3).map((p) => num(p, 255))
    if ([r, g, b].some(Number.isNaN)) return null
    return [r, g, b, clamp(a, 0, 1)]
  }
  const [h, sat, l] = [parseFloat(parts[0]), parseFloat(parts[1]), parseFloat(parts[2])]
  if ([h, sat, l].some(Number.isNaN)) return null
  return [...hslToRgb(h, sat, l), clamp(a, 0, 1)]
}
const onWhite = ([r, g, b, a]) => [r * a + 255 * (1 - a), g * a + 255 * (1 - a), b * a + 255 * (1 - a)]
function rgbToLab([r, g, b]) {
  const lin = (c) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
  const [R, G, B] = [lin(r), lin(g), lin(b)]
  const X = (R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047
  const Y = R * 0.2126 + G * 0.7152 + B * 0.0722
  const Z = (R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116)
  return [116 * f(Y) - 16, 500 * (f(X) - f(Y)), 200 * (f(Y) - f(Z))]
}
function deltaE2000([L1, a1, b1], [L2, a2, b2]) {
  const rad = Math.PI / 180, deg = 180 / Math.PI
  const C1 = Math.hypot(a1, b1), C2 = Math.hypot(a2, b2), Cb = (C1 + C2) / 2
  const G = 0.5 * (1 - Math.sqrt(Cb ** 7 / (Cb ** 7 + 25 ** 7)))
  const a1p = (1 + G) * a1, a2p = (1 + G) * a2
  const C1p = Math.hypot(a1p, b1), C2p = Math.hypot(a2p, b2)
  const h = (b, a) => (b === 0 && a === 0 ? 0 : (Math.atan2(b, a) * deg + 360) % 360)
  const h1p = h(b1, a1p), h2p = h(b2, a2p)
  const dLp = L2 - L1, dCp = C2p - C1p
  let dhp = 0
  if (C1p * C2p !== 0) { dhp = h2p - h1p; if (dhp > 180) dhp -= 360; else if (dhp < -180) dhp += 360 }
  const dHp = 2 * Math.sqrt(C1p * C2p) * Math.sin((dhp / 2) * rad)
  const Lbp = (L1 + L2) / 2, Cbp = (C1p + C2p) / 2
  let hbp = h1p + h2p
  if (C1p * C2p !== 0) { if (Math.abs(h1p - h2p) > 180) hbp += h1p + h2p < 360 ? 360 : -360; hbp /= 2 }
  const T = 1 - 0.17 * Math.cos((hbp - 30) * rad) + 0.24 * Math.cos(2 * hbp * rad) + 0.32 * Math.cos((3 * hbp + 6) * rad) - 0.2 * Math.cos((4 * hbp - 63) * rad)
  const dTheta = 30 * Math.exp(-(((hbp - 275) / 25) ** 2))
  const Rc = 2 * Math.sqrt(Cbp ** 7 / (Cbp ** 7 + 25 ** 7))
  const Sl = 1 + (0.015 * (Lbp - 50) ** 2) / Math.sqrt(20 + (Lbp - 50) ** 2)
  const Sc = 1 + 0.045 * Cbp, Sh = 1 + 0.015 * Cbp * T
  const Rt = -Math.sin(2 * dTheta * rad) * Rc
  return Math.sqrt((dLp / Sl) ** 2 + (dCp / Sc) ** 2 + (dHp / Sh) ** 2 + Rt * (dCp / Sc) * (dHp / Sh))
}
function hueGroup([r, g, b, a]) {
  const [R, G, B] = onWhite([r, g, b, a]).map((v) => v / 255)
  const max = Math.max(R, G, B), min = Math.min(R, G, B), l = (max + min) / 2, d = max - min
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1))
  if (s < 0.12 || d < 0.06) return { group: 'Neutral', hue: 0, l }
  let hue = max === R ? ((G - B) / d) % 6 : max === G ? (B - R) / d + 2 : (R - G) / d + 4
  hue = (hue * 60 + 360) % 360
  const group = hue < 15 || hue >= 340 ? 'Red' : hue < 45 ? 'Orange' : hue < 70 ? 'Yellow' : hue < 160 ? 'Green' : hue < 195 ? 'Teal' : hue < 250 ? 'Blue' : hue < 290 ? 'Indigo / purple' : 'Pink'
  return { group, hue, l }
}

// ---------------------------------------------------------------- text helpers
/** Replace comments with spaces (keeps offsets and line numbers). */
const blank = (s) => s.replace(/[^\n]/g, ' ')
function stripComments(text, kind) {
  let t = text.replace(/\/\*[\s\S]*?\*\//g, blank)
  if (kind !== 'css') t = t.replace(/(^|[^:'"`\\\w])(\/\/[^\n]*)/gm, (m, a, c) => a + blank(c))
  return t
}
/** For a .vue file: [{ kind: 'template'|'script'|'style', start, end }] */
function vueSections(text) {
  const out = []
  const re = /<(template|script|style)\b[^>]*>/g
  let m
  while ((m = re.exec(text))) {
    const tag = m[1]
    const close = tag === 'template' ? findTemplateEnd(text, m.index) : text.indexOf(`</${tag}>`, re.lastIndex)
    if (close < 0) break
    out.push({ kind: tag, start: re.lastIndex, end: close })
    re.lastIndex = close + tag.length + 3
  }
  return out
}
function findTemplateEnd(text, from) {
  // nested <template> tags inside the root template
  const re = /<template\b[^>]*>|<\/template>/g
  re.lastIndex = from
  let depth = 0, m
  while ((m = re.exec(text))) {
    if (m[0].startsWith('</')) { depth--; if (depth === 0) return m.index }
    else if (!m[0].endsWith('/>')) depth++
  }
  return text.length
}

// ---------------------------------------------------------------- scan
const HEX_RE = /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})(?![0-9a-zA-Z_-])/g
const FN_RE = /\b(rgba?|hsla?)\(\s*[^()]*\)/gi
const DECL_RE = /(?:^|[{;\s"'(,])((?:background(?:-color)?|color|border(?:-(?:top|right|bottom|left))?(?:-color)?|outline(?:-color)?|fill|stroke|box-shadow|text-shadow|caret-color|text-decoration-color|backgroundColor|borderColor)\s*:\s*)([^;{}\n]+)/g
const NAMED_RE = new RegExp(`(?:^|[\\s,('"])(${Object.keys(NAMED).join('|')})(?=$|[\\s,;)!'"])`, 'gi')
const VAR_DEF_RE = /(^|[\s{;])(--[\w-]+)\s*:\s*([^;{}]*)/g
const LESS_DEF_RE = /(^|[\s{;])@([\w-]+)\s*:\s*([^;{}]*)/g
const VAR_REF_RE = /var\(\s*(--[a-zA-Z_][\w-]*)/g
const JS_VAR_STR_RE = /['"`](--[a-zA-Z_][\w-]*)['"`]/g
// Runtime definitions: el.style.setProperty('--x', …), vars['--x'] = …, { '--x': … }
const JS_VAR_SET_RE = /(?:setProperty\(\s*['"`](--[a-zA-Z_][\w-]*)['"`]|\[\s*['"`](--[a-zA-Z_][\w-]*)['"`]\s*\]\s*=(?!=)|['"`](--[a-zA-Z_][\w-]*)['"`]\s*:)/g

const literals = new Map() // key → { key, rgba, uses, files:Map, ctx:{} }
const tokenDefs = new Map() // name → [{ file, theme, value, selector }]
const tokenRefs = new Map() // name → { refs, files:Set }
const lessDefs = new Map()
const transparentLike = { transparent: 0, currentColor: 0, inherit: 0 }
let filesScanned = 0

function addLiteral(rgba, ctx, file, raw, shadow = false) {
  const key = rgbaToKey(rgba)
  let L = literals.get(key)
  if (!L) literals.set(key, (L = { key, rgba, uses: 0, files: new Map(), ctx: { tokenCss: 0, tokenLess: 0, rule: 0, inline: 0, js: 0 }, shadow: 0, raw: new Map() }))
  L.uses++
  L.ctx[ctx]++
  if (shadow) L.shadow++
  L.files.set(file, (L.files.get(file) || 0) + 1)
  L.raw.set(raw, (L.raw.get(raw) || 0) + 1)
}

/** Selector stack at every '{' — used to tell light / dark / scoped token blocks. */
function selectorAt(text) {
  const stack = []
  const marks = [] // [offset, selectorChain]
  let last = 0
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (c === '{') { stack.push(text.slice(last, i).trim().split(/[;}]/).pop().trim()); marks.push([i, stack.join(' > ')]); last = i + 1 }
    else if (c === '}') { stack.pop(); marks.push([i, stack.join(' > ')]); last = i + 1 }
    else if (c === ';') last = i + 1
  }
  return (offset) => {
    let lo = 0, hi = marks.length - 1, ans = ''
    while (lo <= hi) { const mid = (lo + hi) >> 1; if (marks[mid][0] < offset) { ans = marks[mid][1]; lo = mid + 1 } else hi = mid - 1 }
    return ans
  }
}
const themeOf = (sel) => {
  if (/dark/i.test(sel)) return 'dark'
  if (sel.includes(' > ')) return 'scoped'
  const parts = sel.split(',').map((s) => s.trim()).filter(Boolean)
  if (parts.length && parts.every((p) => /^(:root|html|body|:host|@theme|\[data-theme=['"]?light['"]?\])$/.test(p))) return 'light'
  return 'scoped'
}

function scanChunk(code, kind, file, lineOffsetText) {
  // kind: 'style' | 'template' | 'script'
  const sel = kind === 'style' ? selectorAt(code) : null
  // token definitions (CSS custom properties)
  const tokenRanges = []
  if (kind === 'style' || kind === 'script') {
    for (const m of code.matchAll(VAR_DEF_RE)) {
      if (kind === 'script' && !/^\s*['"]?--/.test(m[0].trim())) continue
      const start = m.index + m[1].length
      tokenRanges.push([start, start + m[0].length - m[1].length])
      if (kind === 'style') {
        const s = sel(m.index)
        const list = tokenDefs.get(m[2]) || []
        list.push({ file, theme: themeOf(s), selector: s.slice(0, 80), value: m[3].trim().replace(/\s*!important$/, '') })
        tokenDefs.set(m[2], list)
      }
    }
    if (kind === 'style') {
      for (const m of code.matchAll(LESS_DEF_RE)) {
        if (/^(media|import|keyframes|font-face|supports|plugin|charset|layer|theme|apply|tailwind|custom-variant|utility|variant|source)$/.test(m[2])) continue
        const start = m.index + m[1].length
        tokenRanges.push([start, start + m[0].length - m[1].length, 'less'])
        lessDefs.set(m[2], (lessDefs.get(m[2]) || 0) + 1)
      }
    }
  }
  const inShadow = (off) => /shadow\s*:[^;{}]*$/i.test(code.slice(Math.max(0, off - 200), off))
  const ctxAt = (off) => {
    const r = tokenRanges.find(([a, b]) => off >= a && off < b)
    if (r) return r[2] === 'less' ? 'tokenLess' : 'tokenCss'
    return kind === 'style' ? 'rule' : kind === 'template' ? 'inline' : 'js'
  }
  for (const m of code.matchAll(HEX_RE)) {
    const next = code[m.index + m[0].length]
    if (next === '>' || next === '=') continue // <template #add> slot names
    const prev = code.slice(Math.max(0, m.index - 8), m.index)
    if (/v-slot:?$|&$|\w$/.test(prev)) continue // v-slot#x, &#123; entities, ids
    if (kind === 'script' && /['"`]#$/.test(code.slice(m.index - 1, m.index + 1)) && /^#[0-9a-f]{3,4}$/i.test(m[0]) && !/['"`]/.test(next || '')) continue
    addLiteral(hexToRgba(m[0]), ctxAt(m.index), file, m[0].toLowerCase(), inShadow(m.index))
  }
  for (const m of code.matchAll(FN_RE)) {
    const rgba = parseColour(m[0])
    if (rgba) addLiteral(rgba, ctxAt(m.index), file, m[0].replace(/\s+/g, ' ').toLowerCase(), inShadow(m.index))
  }
  for (const d of code.matchAll(DECL_RE)) {
    const value = d[2]
    const vStart = d.index + d[0].length - value.length
    for (const n of value.matchAll(NAMED_RE)) {
      const word = n[1].toLowerCase()
      addLiteral(hexToRgba(NAMED[word]), ctxAt(vStart + n.index), file, word, /shadow/i.test(d[1]))
    }
    for (const w of ['transparent', 'currentColor', 'inherit']) if (new RegExp(`\\b${w}\\b`, 'i').test(value)) transparentLike[w]++
  }
  for (const m of code.matchAll(VAR_REF_RE)) {
    const r = tokenRefs.get(m[1]) || { refs: 0, files: new Set() }
    r.refs++; r.files.add(file); tokenRefs.set(m[1], r)
  }
  if (kind === 'script' || kind === 'template') {
    for (const m of code.matchAll(JS_VAR_SET_RE)) {
      const name = m[1] || m[2] || m[3]
      const list = tokenDefs.get(name) || []
      list.push({ file, theme: 'runtime', selector: 'set from JS', value: '' })
      tokenDefs.set(name, list)
    }
  }
  if (kind === 'script') {
    for (const m of code.matchAll(JS_VAR_STR_RE)) {
      const r = tokenRefs.get(m[1]) || { refs: 0, files: new Set() }
      r.refs++; r.files.add(file); tokenRefs.set(m[1], r)
    }
  }
}

for (const [, dir] of SOURCES) {
  for (const f of walk(dir)) {
    filesScanned++
    const file = rel(f)
    const text = fs.readFileSync(f, 'utf8')
    if (f.endsWith('.vue')) {
      for (const s of vueSections(text)) {
        let chunk = text.slice(s.start, s.end)
        if (s.kind === 'template') chunk = chunk.replace(/<!--[\s\S]*?-->/g, blank)
        else chunk = stripComments(chunk, s.kind === 'style' && /lang=["']?(less|scss)/.test(text.slice(Math.max(0, s.start - 80), s.start)) ? 'less' : s.kind === 'style' ? 'css' : 'js')
        scanChunk(chunk, s.kind, file)
      }
    } else if (/\.(less|scss|css)$/.test(f)) {
      scanChunk(stripComments(text, f.endsWith('.css') ? 'css' : 'less'), 'style', file)
    } else {
      scanChunk(stripComments(text, 'js'), 'script', file)
    }
  }
}

// ---------------------------------------------------------------- tokens: resolve
const PRODUCT_VARS = 'motadata-itsm-frontend-vue3/src/design/variable.less'
const UI_VARS = 'motadata-ui-vue3/src/style/variables.less'
function pickDef(name, theme) {
  const defs = tokenDefs.get(name) || []
  const order = (d) => (d.file === PRODUCT_VARS ? 0 : d.file === UI_VARS ? 1 : 2)
  const wantDark = theme === 'dark'
  const cand = defs.filter((d) => (wantDark ? d.theme === 'dark' && !/\[data-theme=['"]?dark['"]?\]/.test(d.selector) : d.theme === 'light'))
  const fallbackDark = wantDark ? defs.filter((d) => d.theme === 'dark') : []
  const list = cand.length ? cand : fallbackDark.length ? fallbackDark : wantDark ? [] : defs.filter((d) => d.theme === 'scoped')
  return list.sort((a, b) => order(a) - order(b))[0] || null
}
function resolve(value, theme, seen = new Set()) {
  if (!value) return null
  const v = value.trim()
  const m = v.match(/^var\(\s*(--[\w-]+)\s*(?:,\s*(.+))?\)$/)
  if (m) {
    if (seen.has(m[1])) return null
    seen.add(m[1])
    const d = pickDef(m[1], theme) || (theme === 'dark' ? pickDef(m[1], 'light') : null)
    const r = d ? resolve(d.value, theme, seen) : null
    return r || (m[2] ? resolve(m[2], theme, seen) : null)
  }
  const mix = v.match(/^color-mix\(\s*in\s+srgb\s*,\s*(.+?)\s+(\d+(?:\.\d+)?)%\s*,\s*(.+?)(?:\s+\d+(?:\.\d+)?%)?\s*\)$/i)
  if (mix) {
    const a = parseColour(resolve(mix[1], theme, new Set(seen)))
    const p = parseFloat(mix[2]) / 100
    if (!a) return null
    if (mix[3].trim().toLowerCase() === 'transparent') return rgbaToKey([a[0], a[1], a[2], a[3] * p])
    const b = parseColour(resolve(mix[3], theme, new Set(seen)))
    if (!b) return null
    return rgbaToKey([0, 1, 2, 3].map((i) => a[i] * p + b[i] * (1 - p)))
  }
  return parseColour(v) ? v : null
}

// ---------------------------------------------------------------- roles
const ROLES = [
  ['color.brand', '--primary'], ['color.brand.subtle', '--primary-faded-bg'],
  ['color.text', '--page-text-color'], ['color.text.secondary', '--neutral-regular'], ['color.text.disabled', '--button-disabled-text'],
  ['color.surface', '--page-background-color'], ['color.surface.subtle', '--neutral-lightest'],
  ['color.border', '--border-color'], ['color.border.input', '--border-color-input'],
  ['color.success', '--secondary-green'], ['color.warning', '--secondary-orange'], ['color.danger', '--secondary-red'],
  ['color.info', '--blue-600'], ['color.info.subtle', '--blue-50'],
]
const lightOf = (name) => { const d = pickDef(name, 'light'); return d ? resolve(d.value, 'light') : null }
const roleList = []
for (const [id, token] of ROLES) {
  const val = lightOf(token)
  const rgba = parseColour(val)
  if (rgba) roleList.push({ id, token, family: 'core', light: rgbaToKey(rgba), lab: rgbToLab(onWhite(rgba)) })
}
for (const [name] of tokenDefs) {
  const family = /^--severity-/.test(name) ? 'severity' : /^--chart-/.test(name) ? 'data-viz' : null
  if (!family) continue
  const rgba = parseColour(lightOf(name))
  if (rgba) roleList.push({ id: name.slice(2), token: name, family, light: rgbaToKey(rgba), lab: rgbToLab(onWhite(rgba)) })
}
function nearest(rgba, opts = {}) {
  if (opts.shadow) return { role: 'elevation', token: '--shadow-card', family: 'elevation', dE: null, status: 'shadow' }
  const lab = rgbToLab(onWhite(rgba))
  const pick = (list) =>
    list.reduce((best, r) => {
      const dE = deltaE2000(lab, r.lab)
      return !best || dE < best.dE ? { role: r.id, token: r.token, family: r.family, dE } : best
    }, null)
  const core = pick(roleList.filter((r) => r.family === 'core'))
  const fam = pick(roleList.filter((r) => r.family !== 'core'))
  // A severity / chart colour wins only when no core role is close and it is.
  let best = core
  if (fam && (!core || (core.dE >= 5 && fam.dE < 5))) best = fam
  if (!best) return null
  best.dE = Math.round(best.dE * 10) / 10
  best.status = best.dE < 1 ? 'exact' : best.dE < 5 ? 'near' : 'off-palette'
  return best
}

// ---------------------------------------------------------------- outputs
const fileHard = new Map()
const literalsOut = [...literals.values()].map((L) => {
  const hard = L.ctx.rule + L.ctx.inline + L.ctx.js
  for (const [f, n] of L.files) {
    if (!hard) continue
    const e = fileHard.get(f) || { file: f, hard: 0, distinct: new Set() }
    e.hard += n; e.distinct.add(L.key); fileHard.set(f, e)
  }
  const hg = hueGroup(L.rgba)
  return {
    hex: L.key,
    alpha: Math.round(L.rgba[3] * 100) / 100,
    uses: L.uses,
    files: L.files.size,
    hard,
    ctx: L.ctx,
    hue: hg.group,
    h: Math.round(hg.hue),
    l: Math.round(hg.l * 100) / 100,
    written: [...L.raw.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([r]) => r),
    topFiles: [...L.files.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5),
    shadow: L.shadow,
    nearest: nearest(L.rgba, { shadow: L.shadow > L.uses / 2 }),
  }
}).sort((a, b) => b.uses - a.uses)

// fileHard counts only hard-coded occurrences: recount per file precisely
for (const e of fileHard.values()) e.hard = 0
for (const L of literals.values()) {
  const hardShare = (L.ctx.rule + L.ctx.inline + L.ctx.js) / L.uses
  if (!hardShare) continue
  for (const [f, n] of L.files) { const e = fileHard.get(f); if (e) e.hard += n * hardShare }
}
const filesOut = [...fileHard.values()].map((e) => ({ file: e.file, hard: Math.round(e.hard), distinct: e.distinct.size })).sort((a, b) => b.hard - a.hard)

const allNames = new Set([...tokenDefs.keys(), ...tokenRefs.keys()])
const tokensOut = []
const undefinedRefs = []
for (const name of [...allNames].sort()) {
  const defs = tokenDefs.get(name) || []
  const ref = tokenRefs.get(name) || { refs: 0, files: new Set() }
  if (!defs.length) { undefinedRefs.push({ name, refs: ref.refs, files: [...ref.files].slice(0, 5) }); continue }
  const runtime = defs.every((d) => d.theme === 'runtime')
  const lightDef = runtime ? null : pickDef(name, 'light'), darkDef = runtime ? null : pickDef(name, 'dark')
  const light = lightDef ? resolve(lightDef.value, 'light') : null
  const dark = darkDef ? resolve(darkDef.value, 'dark') : null
  const lr = parseColour(light), dr = parseColour(dark)
  tokensOut.push({
    name,
    raw: runtime ? '(set at runtime from JS)' : (lightDef || defs.find((d) => d.value) || defs[0]).value.slice(0, 60),
    runtime,
    light: lr ? rgbaToKey(lr) : null,
    dark: dr ? rgbaToKey(dr) : null,
    colour: !!(lr || dr || /colou?r|bg|background|border|text|shadow|fill|stroke/.test(name) && /#|rgb|hsl|var\(/.test((lightDef || defs[0]).value)),
    refs: ref.refs,
    refFiles: ref.files.size,
    defs: defs.length,
    scoped: defs.every((d) => d.theme === 'scoped'),
    source: (lightDef || defs[0]).file,
    nearest: lr ? nearest(lr) : null,
  })
}

// c. component colour props
const usage = JSON.parse(fs.readFileSync(path.join(SB, 'stories', '_shared', 'usage.json'), 'utf8'))
const COLOUR_PROP = /^(colou?r|bg|background|backgroundColor|textColor|borderColor|fill|iconColor|dotColor)$/i
const TONE_VALUE = /^(primary(-alt)?|secondary|success|error|danger|warning|info|processing|neutral(-\w+)?|default|orange|red|green|blue|yellow|purple|grey|gray|transparent|outline|link|text|ghost|dashed|dark|light|white|black|icon|card-action|none)$/
const props = []
for (const [comp, u] of Object.entries(usage.components)) {
  for (const [prop, vals] of Object.entries(u.props || {})) {
    const colourProp = COLOUR_PROP.test(prop)
    const toneProp = /^(variant|type|tone|status|severity|theme)$/i.test(prop)
    if (!colourProp && !toneProp && !/^(darkVariant|lightVariant|outline|danger)$/.test(prop)) continue
    for (const [value, count] of Object.entries(vals)) {
      if (value === '(not set)') continue
      const isColour = !!parseColour(value) || /^var\(--/.test(value)
      if (colourProp || isColour || (toneProp && TONE_VALUE.test(value)) || /^(darkVariant|lightVariant|outline|danger)$/.test(prop)) {
        if (toneProp && prop.toLowerCase() === 'type' && !TONE_VALUE.test(value) && !isColour) continue
        props.push({ component: comp, prop, value, count, swatch: parseColour(value) ? rgbaToKey(parseColour(value)) : null })
      }
    }
  }
}
props.sort((a, b) => a.component.localeCompare(b.component) || a.prop.localeCompare(b.prop) || b.count - a.count)

// d. consolidation
const consolidation = {}
const bump = (r, kind, status, n = 1) => {
  const key = r?.role || '(none)'
  const c = (consolidation[key] ||= { role: key, token: r?.token, family: r?.family || 'core', literals: 0, literalUses: 0, tokens: 0, exact: 0, near: 0, off: 0 })
  c[kind] += 1
  if (kind === 'literals') c.literalUses += n
  c[status === 'exact' ? 'exact' : status === 'near' || status === 'shadow' ? 'near' : 'off']++
}
for (const L of literalsOut) bump(L.nearest, 'literals', L.nearest?.status, L.uses)
for (const t of tokensOut) if (t.light && t.nearest) bump(t.nearest, 'tokens', t.nearest.status)

const colourTokens = tokensOut.filter((t) => t.light || t.dark)
const out = {
  generated: new Date().toISOString(),
  scanned: { files: filesScanned, roots: SOURCES.map(([k, d]) => rel(d)), skipped },
  themes: {
    light: `${PRODUCT_VARS} :root (wins) + ${UI_VARS} :root / [data-theme='light']`,
    dark: `body[data-theme='dark-theme'] in ${PRODUCT_VARS} (the product's dark theme). The UI library's [data-theme='dark'] block is used only where the product does not override it.`,
  },
  roles: roleList.map(({ lab, ...r }) => r),
  totals: {
    literals: literalsOut.length,
    literalUses: literalsOut.reduce((a, l) => a + l.uses, 0),
    hardCodedUses: literalsOut.reduce((a, l) => a + l.hard, 0),
    hardCodedLiterals: literalsOut.filter((l) => l.hard > 0).length,
    filesWithHardCoded: filesOut.length,
    tokens: tokensOut.length,
    colourTokens: colourTokens.length,
    unusedTokens: tokensOut.filter((t) => t.refs === 0).length,
    unusedColourTokens: colourTokens.filter((t) => t.refs === 0).length,
    undefinedRefs: undefinedRefs.length,
    shadowLiterals: literalsOut.filter((l) => l.nearest?.status === 'shadow').length,
    runtimeTokens: tokensOut.filter((t) => t.runtime).length,
    offPalette: literalsOut.filter((l) => l.nearest?.status === 'off-palette').length,
    near: literalsOut.filter((l) => l.nearest?.status === 'near').length,
    exact: literalsOut.filter((l) => l.nearest?.status === 'exact').length,
    coreRoles: roleList.filter((r) => r.family === 'core').length,
    lessColourVars: lessDefs.size,
    transparentLike,
  },
  literals: literalsOut,
  files: filesOut,
  tokens: tokensOut,
  undefinedRefs: undefinedRefs.sort((a, b) => b.refs - a.refs),
  props,
  consolidation: Object.values(consolidation).sort((a, b) => (a.family === 'core' ? 0 : 1) - (b.family === 'core' ? 0 : 1) || b.literalUses - a.literalUses),
}
fs.writeFileSync(OUT, JSON.stringify(out))
console.log('colours.json:', JSON.stringify(out.totals), '\nskipped:', skipped.map((s) => `${s.file} (${s.kb} KB)`).join(', ') || 'none', '\nsize KB:', Math.round(fs.statSync(OUT).size / 1024))
