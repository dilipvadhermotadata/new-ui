/**
 * Build `items` for an allVariants() section from usage.json when the section
 * belongs to a DIFFERENT component than the sheet's `name` (e.g. MRow props on
 * the MCol sheet, MStep props on the MSteps sheet), or when the rendered prop
 * differs from the written one (MCol `size` → a sample row).
 *
 *   items: itemsFor('MRow', 'justify', ['start', 'center', 'end'], { default: 'start' })
 *
 * Values the product writes that are not in `values` are appended with
 * `invalid: true` (amber "not in library" chip).
 */
import { usageOf } from './VariantSheet'

export function itemsFor(name, prop, values, opts = {}) {
  const { default: def, propsFor = (v) => ({ [prop]: v }), showInvalid = true, ignore = [] } = opts
  const u = usageOf(name)
  const vals = u.props?.[prop] || {}
  // A prop the product never writes is "not set" on every use.
  const notSet = u.props?.[prop] ? vals['(not set)'] || 0 : u.uses
  const known = values.map(String)
  const items = values.map((v) => ({
    label: String(v),
    props: propsFor(v),
    count: (vals[String(v)] || 0) + (def !== undefined && String(def) === String(v) ? notSet : 0),
  }))
  if (showInvalid)
    for (const [v, c] of Object.entries(vals))
      if (!v.startsWith('(') && !known.includes(v) && !ignore.includes(v))
        items.push({ label: v, props: propsFor(v), count: c, invalid: true })
  return items
}
