/**
 * One-off: move the sidebar to the reference layout.
 *   Components/<Group>/<Name>  → Components/<Name>   (flat, A–Z, like the reference)
 *   Components/Layout/*, Divider → Layout/<Name>
 *   Foundations/*               → Foundation/*
 *   Product/<Group>/<Name>      → App Components/<Group>/<Name>
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const STORIES = path.resolve(here, '..', 'stories')
const RENAME = { 'Data': 'Empty States', 'Confirm dialog': 'Confirm Dialog', 'Toast & Notification': 'Toast & Notification' }
const APP_GROUP = { 'Data Display': 'Display', 'Data Entry': 'Forms', 'Feedback': 'Feedback & Loading' }

const map = (t) => {
  let m
  if ((m = t.match(/^Components\/Layout\/(.+)$/))) return `Layout/${m[1]}`
  if (t === 'Components/General/Divider') return 'Layout/Divider'
  if ((m = t.match(/^Components\/[^/]+\/(.+)$/))) return `Components/${RENAME[m[1]] || m[1]}`
  if ((m = t.match(/^Foundations\/(.+)$/))) return `Foundation/${m[1]}`
  if ((m = t.match(/^Product\/([^/]+)\/(.+)$/))) return `App Components/${APP_GROUP[m[1]] || m[1]}/${m[2]}`
  return t
}
const files = []
;(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name)
    if (e.isDirectory()) walk(p)
    else if (/\.(stories\.js|mdx)$/.test(e.name)) files.push(p)
  }
})(STORIES)
let n = 0
for (const f of files) {
  const src = fs.readFileSync(f, 'utf8')
  const out = src.replace(/(title:\s*|<Meta\s+title=)(['"])((?:Components|Foundations|Product)\/[^'"]+)\2/g, (all, pre, q, t) => {
    const nt = map(t)
    if (nt !== t) n++
    return `${pre}${q}${nt}${q}`
  })
  if (out !== src) fs.writeFileSync(f, out)
}
console.log('retitled', n)
