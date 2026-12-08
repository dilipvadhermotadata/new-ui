/**
 * Prefixes root image paths in the built Storybook so it works under a sub-path
 * such as https://<user>.github.io/<repo>/.
 *
 *   node scripts/rebase-static.mjs /serviceops-design-system/
 *
 * Product code builds URLs like `/images/${name}` at runtime, which Vite's
 * `base` can't rewrite, so the built files are patched instead.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const base = process.argv[2]
if (!base || !base.startsWith('/') || !base.endsWith('/')) {
  console.error('Usage: node scripts/rebase-static.mjs /<repo>/')
  process.exit(1)
}

const site = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'storybook-static')
const pattern = /(["'`(])\/images\//g
let changed = 0

for (const entry of fs.readdirSync(site, { recursive: true })) {
  const file = path.join(site, entry)
  if (!/\.(js|css|html)$/.test(file) || !fs.statSync(file).isFile()) continue
  const text = fs.readFileSync(file, 'utf8')
  const next = text.replace(pattern, `$1${base}images/`)
  if (next !== text) {
    fs.writeFileSync(file, next)
    changed++
  }
}
console.log(`Rebased /images/ to ${base}images/ in ${changed} files.`)
