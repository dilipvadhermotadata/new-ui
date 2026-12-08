// <MTooltip> → the product tooltip with the suggested Tooltip rules:
// short bubble (max 240px), 12px text, and the same 0.4s hover delay everywhere.
import { h } from 'vue'
import '../overlays.css'

export default (p, slots, { Orig, ref }) =>
  h(
    Orig,
    {
      ...p,
      ref,
      mouseEnterDelay: p.mouseEnterDelay ?? 0.4,
      overlayClassName: ['ds-sg-tooltip', p.overlayClassName].filter(Boolean).join(' '),
    },
    slots
  )
