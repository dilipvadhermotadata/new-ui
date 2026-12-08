/**
 * Helpers for "Suggested" specs (stories/_proposed/specs/*.js).
 */
import { h, resolveComponent } from 'vue'
import usage from '../_shared/usage.json'

/** Product uses of `name` where `prop` is one of `values` (usage.json). */
export const used = (name, prop, values) =>
  values.reduce((n, v) => n + (usage.components[name]?.props?.[prop]?.[v] || 0), 0)

/** Total product uses of a component (0 if never used). */
export const usesOf = (name) => usage.components[name]?.uses || 0

/** Sum of usesOf for several components. */
export const usesOfAll = (names) => names.reduce((n, c) => n + usesOf(c), 0)

/** Render function for a product icon (MIcon) by name. */
export const icon = (name, props = {}) => () => h(resolveComponent('MIcon'), { name, ...props })

/** Cell helper: { label, render } */
export const cell = (label, render) => ({ label, render })

/** A row of samples with a gap (for "in context" cells). */
export const row = (children, gap = 8) => h('div', { style: `display:flex;align-items:center;gap:${gap}px;flex-wrap:wrap` }, children)

/** A column of samples with a gap. */
export const col = (children, gap = 8, width) =>
  h('div', { style: `display:flex;flex-direction:column;gap:${gap}px;${width ? `width:${width}px` : ''}` }, children)

/** Every product component (usage.json) whose name matches `re`, most used first. */
export const namesMatching = (re) =>
  Object.keys(usage.components).filter((n) => re.test(n)).sort((a, b) => usesOf(b) - usesOf(a))

/**
 * Render a REAL product component as it looks today (for "Today" columns):
 *   today('MButton', { variant: 'primary' }, 'Save')
 * `label` is the default slot (string or render fn); `slots` adds named slots.
 */
// Always the untouched product component (not the Before | Suggested wrapper),
// so the "today" column stays today's look in either toolbar mode.
const product = (name) => {
  const C = resolveComponent(name)
  return (C && C.__orig) || C
}

export const today = (name, props = {}, label, slots = {}) => () =>
  h(product(name), props, {
    ...(label === undefined ? {} : { default: typeof label === 'function' ? label : () => label }),
    ...slots,
  })

/** Several "today" samples with a small caption under each (the variants in use today). */
export const variants = (items) => () =>
  h('div', { class: 'uc-variants' }, items.map(([caption, render]) => h('div', { class: 'uc-variant' }, [h('div', { class: 'uc-variant-sample' }, [render()]), h('div', { class: 'uc-variant-caption' }, caption)])))
