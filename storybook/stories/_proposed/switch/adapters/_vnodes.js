// Helpers for adapters that read child components from a slot (tabs, steps, menus).
// The leading underscore keeps this file out of the adapter registry
// (make.js registers adapters/<Name>.js by file name; no component is named "_vnodes").
import { Fragment, Comment, Text, camelize } from 'vue'

/** Flatten fragments / v-for arrays and drop comments. */
export function flat(nodes) {
  const out = []
  const walk = (n) => {
    if (n == null || typeof n === 'boolean') return
    if (Array.isArray(n)) return n.forEach(walk)
    if (n.type === Comment) return
    if (n.type === Fragment) return walk(n.children)
    out.push(n)
  }
  walk(nodes)
  return out
}

/** Visible text of vnodes (for labels given as slots). */
export function textOf(nodes) {
  let s = ''
  const walk = (n) => {
    if (n == null || typeof n === 'boolean') return
    if (typeof n === 'string' || typeof n === 'number') { s += n; return }
    if (Array.isArray(n)) return n.forEach(walk)
    if (n.type === Text) { s += n.children; return }
    if (n.type === Comment) return
    if (typeof n.children === 'string') { s += n.children; return }
    if (Array.isArray(n.children)) return n.children.forEach(walk)
    if (n.children && typeof n.children.default === 'function') walk(n.children.default())
  }
  walk(nodes)
  return s.trim()
}

/** Props of a child vnode with camelCased keys. */
export function propsOf(v) {
  const out = {}
  for (const [k, val] of Object.entries(v.props || {})) out[camelize(k)] = val
  return out
}

const isTrue = (v) => v === '' || v === true || v === 'true'

/** <MTabPane key tab> children → [{ key, label, content, disabled, forceRender }] */
export function panesOf(nodes) {
  return flat(nodes)
    .filter((v) => typeof v.type === 'object')
    .map((v, i) => {
      const pr = propsOf(v)
      const tabSlot = v.children?.tab
      return {
        key: String(v.key ?? pr.key ?? i),
        label: typeof pr.tab === 'string' || typeof pr.tab === 'number' ? String(pr.tab) : tabSlot ? textOf(tabSlot()) : textOf(pr.tab) || String(v.key ?? i),
        render: tabSlot || (pr.tab && typeof pr.tab === 'object' ? () => pr.tab : undefined),
        content: v.children?.default,
        disabled: isTrue(pr.disabled),
        forceRender: isTrue(pr.forceRender),
      }
    })
}

/** Call a listener from attrs: Vue merges v-model + @update into an array of handlers. */
export function call(fn, ...args) {
  if (Array.isArray(fn)) fn.forEach((f) => typeof f === 'function' && f(...args))
  else if (typeof fn === 'function') fn(...args)
}
