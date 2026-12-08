// <MDataError> → <DsEmptyState variant="error">
import { h } from 'vue'
import DsEmptyState from '../../DsEmptyState.vue'
import { slotText } from '../text'

export default (p, slots) =>
  h(DsEmptyState, {
    variant: 'error',
    size: p.size === 'small' ? 'sm' : 'md',
    title: slotText(slots.default) || 'Could not load the data',
    description: 'Try again. If it keeps failing, contact your administrator.',
    class: p.class,
    style: p.style,
  })
