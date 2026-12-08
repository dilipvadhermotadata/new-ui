/**
 * Counts how the product uses every M* and Floto* component, prop by prop.
 * Output: stories/_shared/usage.json, read by the "All variants" sheets.
 *
 *   node scripts/usage-scan.mjs
 *
 * For each component tag (<MButton> or <m-button>) in the product's app code
 * (tests excluded) it records: total uses, files, and for every prop the
 * values written in the code:
 *   variant="primary"      → "primary"
 *   :variant="'primary'"   → "primary"
 *   :variant="x ? a : b"   → "(dynamic)"
 *   outline                → "true"
 *   :shadow="false"        → "false"
 *   (prop not written)     → counted under "(not set)"
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(here, '..', '..')
const SRC = path.join(ROOT, 'motadata-itsm-frontend-vue3', 'src')
const OUT = path.resolve(here, '..', 'stories', '_shared', 'usage.json')

const files = []
;(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name)
    if (e.isDirectory()) {
      if (!/^(node_modules|__tests__|tests|e2e)$/.test(e.name)) walk(p)
    } else if (e.name.endsWith('.vue')) files.push(p)
  }
})(SRC)

const STYLE_PROPS = new Set(['variant', 'type', 'size', 'shape', 'outline', 'danger', 'color', 'mode', 'status', 'direction', 'orientation', 'bordered', 'dashed', 'ghost', 'rounded', 'banner'])
const SKIP =/^(class|style|id|key|ref|slot|name-attr|tabindex|title|placeholder|aria-.*|data-.*|role)$/
const toPascal = (t) => t.replace(/(^|-)(\w)/g, (_, __, c) => c.toUpperCase())
const camel = (s) => s.replace(/-(\w)/g, (_, c) => c.toUpperCase())
// M* and Floto* tags, plus the globally registered components with other names
// (src/plugins.js / components index): AdminPage, BaseScrollView, vee-validate
// VForm / VField / VErrorMessage and vue-virtual-scroller.
const OTHER_GLOBALS = ['AdminPage', 'BaseScrollView', 'VForm', 'VField', 'VErrorMessage', 'RecycleScroller', 'DynamicScrollerItem', 'DynamicScroller']
const kebabOf = (s) => s.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()
const TAG = new RegExp(
  `<((?:M|Floto)[A-Z]\\w*|(?:m|floto)-[a-z][\\w-]*|${OTHER_GLOBALS.join('|')}|${OTHER_GLOBALS.map(kebabOf).join('|')})(?=[\\s/>])((?:[^>"']|"[^"]*"|'[^']*')*)>`,
  'g'
)
const ATTR = /(?:^|\s)([:@#]?)(v-[\w-]+(?::[\w.-]+)?|[\w-]+(?:[:.][\w-]+)*)(?:\s*=\s*("([^"]*)"|'([^']*)'))?/g

const data = {}
for (const f of files) {
  const text = fs.readFileSync(f, 'utf8')
  const seen = new Set()
  for (const m of text.matchAll(TAG)) {
    const name = m[1].includes('-') ? toPascal(m[1]) : m[1]
    const c = (data[name] ??= { uses: 0, files: 0, props: {} })
    c.uses++
    if (!seen.has(name)) { seen.add(name); c.files++ }
    const written = new Set()
    const style = {} // values of style props on this one use, for pair counts
    for (const a of m[2].matchAll(ATTR)) {
      const [, prefix, rawName, quoted, dq, sq] = a
      if (prefix === '@' || prefix === '#' || rawName.startsWith('v-')) continue
      const prop = camel(rawName)
      if (SKIP.test(rawName)) continue
      const raw = (dq ?? sq ?? '').trim()
      let value
      if (!quoted) value = 'true'
      else if (prefix === ':') {
        if (/^'[^']*'$|^"[^"]*"$/.test(raw)) value = raw.slice(1, -1)
        else if (/^(true|false|-?\d+(\.\d+)?)$/.test(raw)) value = raw
        else value = '(dynamic)'
      } else value = raw
      if (value.length > 40) value = value.slice(0, 40) + '…'
      const p = (c.props[prop] ??= {})
      p[value] = (p[value] || 0) + 1
      written.add(prop)
      if (STYLE_PROPS.has(prop)) style[prop] = value
    }
    // Pair counts, e.g. "outline=true|variant=error", so a sheet can show
    // how often a combination is used. Keys are sorted by prop name.
    const keys = Object.keys(style).sort()
    for (let i = 0; i < keys.length; i++)
      for (let j = i + 1; j < keys.length; j++) {
        const k = `${keys[i]}=${style[keys[i]]}|${keys[j]}=${style[keys[j]]}`
        c.pairs ??= {}
        c.pairs[k] = (c.pairs[k] || 0) + 1
      }
  }
}
// "(not set)" = uses that do not write the prop at all
for (const c of Object.values(data))
  for (const [prop, vals] of Object.entries(c.props)) {
    const setCount = Object.values(vals).reduce((a, b) => a + b, 0)
    if (c.uses - setCount > 0) vals['(not set)'] = c.uses - setCount
  }

const sorted = Object.fromEntries(Object.entries(data).sort((a, b) => b[1].uses - a[1].uses))
fs.writeFileSync(OUT, JSON.stringify({ generated: new Date().toISOString().slice(0, 10), files: files.length, components: sorted }, null, 1))
console.log(`usage.json: ${Object.keys(sorted).length} components from ${files.length} files`)
console.log('MButton variant:', JSON.stringify(sorted.MButton?.props.variant))
