// <MDivider> → <DsDivider>. Same line colour and 16px margin as the product;
// vertical dividers get 8px either side (Ant's vertical margin). dashed and
// darkVariant are dropped: the spec keeps one line colour and style.
import { h, Comment } from 'vue'
import DsDivider from '../../DsDivider.vue'

const ALIGN = { left: 'start', start: 'flush-start', right: 'end', end: 'flush-end' }

export default (p, slots, { bool }) => {
  const vertical = p.type === 'vertical'
  const label = !vertical && slots.default?.().some((n) => n.type !== Comment && (typeof n.children !== 'string' || n.children.trim()))
  return h(
    DsDivider,
    {
      orientation: vertical ? 'vertical' : 'horizontal',
      spacing: vertical ? 'sm' : 'md',
      class: [
        p.class,
        label && ALIGN[p.orientation] && `ds-divider--${ALIGN[p.orientation]}`,
      ],
      style: p.style,
    },
    label ? { default: slots.default } : undefined
  )
}
