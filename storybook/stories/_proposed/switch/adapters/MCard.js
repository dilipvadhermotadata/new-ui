// <MCard> → <DsCard>. Product slots: #header → title, #extra → actions (right of
// the title), #actions → footer, #cover → top of the body.
import { h } from 'vue'
import DsCard from '../../DsCard.vue'

const skeleton = () =>
  h('div', { style: 'display:flex;flex-direction:column;gap:8px' }, [100, 80, 60].map((w) =>
    h('span', { style: `display:block;height:12px;width:${w}%;border-radius:4px;background:var(--neutral-lightest)` })))

export default (p, slots, { bool }) => {
  const bordered = p.bordered === undefined ? true : bool(p.bordered)
  return h(
    DsCard,
    {
      bodyStyle: p.bodyStyle,
      class: [p.class, !bordered && 'ds-card--flat', bool(p.shadow) && 'ds-card--raised', bool(p.hoverable) && 'ds-card--hoverable'],
      style: p.style,
    },
    {
      ...(slots.header ? { header: slots.header } : {}),
      ...(slots.extra ? { actions: slots.extra } : {}),
      ...(slots.actions ? { footer: slots.actions } : {}),
      default: () => [slots.cover ? h('div', { style: 'margin:-16px -16px 12px' }, slots.cover()) : null, bool(p.loading) ? skeleton() : slots.default?.()],
    }
  )
}
