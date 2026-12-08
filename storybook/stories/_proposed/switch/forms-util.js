/**
 * Helpers for the Forms adapters (switch/adapters/M*.js): read options that a
 * story or product template passes as child components (<MSelectOption>,
 * <MRadio>, <MCheckbox>) and send a value back through every product event.
 */
import { Fragment, Comment, Text } from 'vue'

const nameOf = (vn) => (vn && typeof vn.type === 'object' ? vn.type.name || vn.type.__name : '') || ''

/** Flatten a slot's vnodes (fragments, v-for). */
export function flatten(nodes) {
  const out = []
  for (const vn of [].concat(nodes || [])) {
    if (!vn || vn.type === Comment) continue
    if (vn.type === Fragment) out.push(...flatten(vn.children))
    else out.push(vn)
  }
  return out
}

/** Plain text of vnodes / a slot (labels of options). */
export function textOf(nodes) {
  return flatten(typeof nodes === 'function' ? nodes() : nodes)
    .map((vn) => {
      if (vn.type === Text) return vn.children
      if (typeof vn.children === 'string') return vn.children
      if (Array.isArray(vn.children)) return textOf(vn.children)
      if (vn.children && typeof vn.children.default === 'function') return textOf(vn.children.default())
      return ''
    })
    .join('')
    .trim()
}

const propOf = (vn, k) => {
  const p = vn.props || {}
  return p[k] ?? p[k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase())]
}

/** Options from child components whose name matches `re` (MSelectOption, MRadio, MCheckbox …). Opt groups set `group`. */
export function optionsFromSlot(slot, re, group) {
  if (typeof slot !== 'function') return []
  const out = []
  for (const vn of flatten(slot())) {
    const n = nameOf(vn)
    if (/OptGroup/i.test(n)) {
      const label = propOf(vn, 'label') || (vn.children?.label ? textOf(vn.children.label()) : '')
      out.push(...optionsFromSlot(vn.children?.default, re, label))
    } else if (re.test(n)) {
      const value = propOf(vn, 'value')
      const label = vn.children?.default ? textOf(vn.children.default()) : propOf(vn, 'label') || propOf(vn, 'title') || String(value)
      const disabled = propOf(vn, 'disabled')
      out.push({ value, label, disabled: disabled === '' || disabled === true, group })
    }
  }
  return out
}

/** Product option objects ({ text | label | title | name, value | key | id }). */
export const normalizeOptions = (list = []) =>
  list.map((o) =>
    typeof o === 'object' && o !== null
      ? { value: o.value ?? o.key ?? o.id, label: String(o.text ?? o.label ?? o.title ?? o.name ?? o.value ?? ''), description: o.description, disabled: !!o.disabled, group: o.group }
      : { value: o, label: String(o) }
  )

/** Call every product listener that exists, with the same value. */
export const emitAll = (p, names, ...args) =>
  names.forEach((n) => [].concat(p[n] || []).forEach((fn) => typeof fn === 'function' && fn(...args)))

export const SIZE = (s) => (s === 'small' || s === 'sm' ? 'sm' : 'md')
