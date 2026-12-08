// <MNoData> → <DsEmptyState variant="empty">
// The product slot text becomes the title ("No data" when nothing is passed).
import { h } from 'vue'
import DsEmptyState from '../../DsEmptyState.vue'
import { slotText } from '../text'

export default (p, slots) =>
  h(DsEmptyState, {
    variant: 'empty',
    size: p.size === 'small' ? 'sm' : 'md',
    title: slotText(slots.default) || 'No data',
    class: p.class,
    style: p.style,
  })
