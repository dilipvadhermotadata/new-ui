/**
 * Builds an `items` section for allVariants() with product usage counts.
 * Unlike a plain `{ prop, values }` section it also credits the default value
 * with every use that never writes the prop (VariantSheet only does that for
 * props the product writes at least once), and notes "set from code" uses.
 *
 *   section('MSwitch', 'size', ['small', 'default'], { default: 'default' })
 */
import { h } from 'vue'
import { usageOf } from '../../_shared/VariantSheet'

const coerce = (v) => (v === 'true' ? true : v === 'false' ? false : /^-?\d+(\.\d+)?$/.test(v) ? Number(v) : v)

export function section(name, prop, values, opts = {}) {
  const { default: def, title, hint, props, slot, wrap, component, itemProps = (v) => ({ [prop]: v }) } = opts
  const u = usageOf(name)
  const vals = (u.props && u.props[prop]) || {}
  const written = Object.entries(vals).filter(([k]) => k !== '(not set)').reduce((a, [, c]) => a + c, 0)
  const notSet = u.uses - written
  const items = values.map((v) => ({
    label: String(v),
    props: itemProps(v),
    count: (vals[String(v)] || 0) + (def !== undefined && String(v) === String(def) ? notSet : 0),
  }))
  for (const [v, c] of Object.entries(vals)) {
    if (v.startsWith('(') || values.map(String).includes(v)) continue
    items.push({ label: v, props: itemProps(coerce(v)), count: c, invalid: true })
  }
  const dyn = vals['(dynamic)']
  const fullHint = [hint, dyn ? `+${dyn} set from code` : null].filter(Boolean).join(' · ') || undefined
  return { title: title || prop, hint: fullHint, props, slot, wrap, component, items }
}

// Placeholder sample for a prop that does nothing on this component.
const NoEffect = { name: 'NoEffect', render: () => h('span', { class: 'vs-section-hint' }, 'no effect') }

/** Props the product writes on a component that does not declare them. */
export function notProps(name, propNames, title = 'written in the product, not a prop of this component') {
  const u = usageOf(name)
  const items = propNames
    .map((p) => {
      const vals = (u.props && u.props[p]) || {}
      const n = Object.entries(vals).filter(([k]) => k !== '(not set)').reduce((a, [, c]) => a + c, 0)
      return { label: p, component: NoEffect, props: {}, slot: '', count: n, invalid: true }
    })
    .filter((i) => i.count > 0)
  return items.length ? { title, items } : null
}

/** Wraps a sample in a fixed-width box so inputs stay readable in the grid. */
export const width = (w) => (el) => h('div', { style: `width:${w}px` }, [el])

/** Drops null sections (e.g. notProps() when nothing applies). */
export const compact = (list) => list.filter(Boolean)
