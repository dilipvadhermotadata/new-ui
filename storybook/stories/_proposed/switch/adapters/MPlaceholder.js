// <MPlaceholder> → <DsSkeleton>
// type list / bullets → the list preset; default → text lines (lines → rows).
// A custom SVG shape in the default slot has no preset, so it keeps the product
// loader but in the suggested skeleton colours.
import { h } from 'vue'
import DsSkeleton from '../../DsSkeleton.vue'

export default (p, slots, { Orig, ref }) => {
  if (slots.default) {
    return h(Orig, { ...p, ref, primaryColor: '#f1f4f8', secondaryColor: '#e3e8f2' }, slots)
  }
  const list = p.type === 'list' || p.type === 'bullets'
  const lines = Number(p.lines ?? 20) || 20
  return h(DsSkeleton, {
    preset: list ? 'list' : 'text',
    rows: list ? Math.min(Math.max(Math.round(lines / 4), 2), 8) : Math.min(lines, 20),
    class: p.class,
    style: p.style,
  })
}
