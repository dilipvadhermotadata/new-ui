// <MPopover> → the product popover with the suggested Popover surface.
// Dropdowns and pickers are built on MPopover, so it renders the product
// component itself (trigger slot, exposed show / hide / toggle) and only adds
// .ds-sg-popover; the product's own overlay classes stay.
import { h } from 'vue'
import '../overlays.css'

export default (p, slots, { Orig, ref }) =>
  h(
    Orig,
    { ...p, ref, overlayClassName: ['ds-sg-popover', p.overlayClassName].filter(Boolean).join(' ') },
    slots
  )
