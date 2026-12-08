// <MInputGroup compact> → a row of suggested controls joined edge to edge (forms.css .ds-input-group)
import { h } from 'vue'

export default (p, slots, { bool }) =>
  h('div', { class: ['ds-input-group', bool(p.compact) && 'ds-input-group--compact', p.class], style: p.style, role: 'group' }, slots.default?.())
