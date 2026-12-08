/**
 * Adds `export const AllVariants = autoVariants(meta, '<GlobalName>')` to every
 * App Components story file (stories/product/**), turning `export default {…}`
 * into `const meta = {…}; export default meta` so the sheet can read it.
 * Idempotent: files that already export AllVariants are left alone.
 *
 *   node scripts/add-all-variants.mjs
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { parse } from '@babel/parser'

const here = path.dirname(fileURLToPath(import.meta.url))
const SB = path.resolve(here, '..')
const STORIES = path.join(SB, 'stories', 'product')
const SRC = path.resolve(SB, '..', 'motadata-itsm-frontend-vue3', 'src')
const SKIP_FILES = new Set(['AllPickers.stories.js']) // several pickers, no single component

// Global registration name of a _base-*.vue file (same rule as _globals.js,
// preferring an explicit Floto*/M* `name:` in the file).
const pascal = (s) => s.replace(/(^|[-_])(\w)/g, (_, __, c) => c.toUpperCase())
function globalName(file) {
  const text = fs.readFileSync(file, 'utf8')
  const names = [...text.matchAll(/\bname:\s*['"](\w+)['"]/g)].map((m) => m[1])
  return names.find((n) => /^(Floto|M[A-Z])/.test(n)) || names[names.length - 1] || 'Floto' + pascal(path.basename(file, '.vue').replace(/^_base-/, ''))
}
const resolveImport = (spec, from) => {
  const map = [['@components/', path.join(SRC, 'components') + '/'], ['@/', SRC + '/'], ['@src/', SRC + '/']]
  for (const [k, v] of map) if (spec.startsWith(k)) return path.join(v, spec.slice(k.length))
  if (spec.startsWith('.')) return path.resolve(path.dirname(from), spec)
  return null
}

const files = []
;(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name)
    if (e.isDirectory()) walk(p)
    else if (e.name.endsWith('.stories.js')) files.push(p)
  }
})(STORIES)

let added = 0
const report = []
for (const f of files) {
  if (SKIP_FILES.has(path.basename(f))) { report.push(`skip ${path.basename(f)}`); continue }
  let src = fs.readFileSync(f, 'utf8')
  if (/export const AllVariants\b/.test(src)) continue
  const ast = parse(src, { sourceType: 'module' })
  const body = ast.program.body
  const def = body.find((n) => n.type === 'ExportDefaultDeclaration')
  let compId
  const findComp = (obj) => obj.properties.find((p) => p.key?.name === 'component')?.value?.name
  if (def?.declaration.type === 'ObjectExpression') compId = findComp(def.declaration)
  else if (def?.declaration.type === 'Identifier' && def.declaration.name === 'meta') {
    const decl = body.find((n) => n.type === 'VariableDeclaration' && n.declarations[0].id.name === 'meta')
    compId = findComp(decl.declarations[0].init)
  } else { report.push(`?? ${path.basename(f)}: unexpected default export`); continue }
  const imp = body.find((n) => n.type === 'ImportDeclaration' && n.specifiers.some((s) => s.local.name === compId))
  const target = imp && resolveImport(imp.source.value, f)
  const file = target && [target, target + '.vue'].find((p) => fs.existsSync(p))
  const name = file ? globalName(file) : compId
  // 1. meta binding
  if (def.declaration.type === 'ObjectExpression') {
    src = src.slice(0, def.start) + 'const meta = ' + src.slice(def.declaration.start, def.declaration.end) + '\nexport default meta' + src.slice(def.end)
  }
  // 2. import (after the last import)
  const lastImp = [...parse(src, { sourceType: 'module' }).program.body].filter((n) => n.type === 'ImportDeclaration').pop()
  const relShared = path.relative(path.dirname(f), path.join(SB, 'stories', '_shared', 'AutoVariants')).replace(/\\/g, '/')
  const importLine = `import { autoVariants } from '${relShared.startsWith('.') ? relShared : './' + relShared}'\n`
  src = lastImp ? src.slice(0, lastImp.end) + '\n' + importLine.trimEnd() + src.slice(lastImp.end) : importLine + src
  // 3. the story
  src = src.trimEnd() + `\n\n/** Every variant this component offers, with how often the product uses each one. */\nexport const AllVariants = autoVariants(meta, '${name}')\n`
  fs.writeFileSync(f, src)
  added++
  report.push(`ok ${path.relative(STORIES, f).replace(/\\/g, '/')} → ${name}`)
}
console.log(report.join('\n'))
console.log(`\nadded ${added} of ${files.length}`)
