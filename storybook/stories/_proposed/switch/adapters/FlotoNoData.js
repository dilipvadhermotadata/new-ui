// <FlotoNoData> → <DsEmptyState>
// Default type "flotomate" (the product's grey info line) becomes the small
// empty state: same place and message, an icon above it and room for an action.
// Any other type renders the product component, whose inner <MNoData> switches
// through adapters/MNoData.js.
import { h } from 'vue'
import DsEmptyState from '../../DsEmptyState.vue'
import { slotText } from '../text'

export default (p, slots, { Orig, ref }) => {
  if (p.type && p.type !== 'flotomate') return h(Orig, { ...p, ref }, slots)
  return h(
    'div',
    { class: ['flex items-center justify-center flex-1', p.class], style: p.style },
    [
      h(
        DsEmptyState,
        { variant: 'empty', size: 'sm', title: slotText(slots.message) || 'No data available' },
        slots.action ? { actions: slots.action } : undefined
      ),
    ]
  )
}
