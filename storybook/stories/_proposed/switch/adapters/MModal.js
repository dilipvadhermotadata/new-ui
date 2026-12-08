// <MModal> → the product modal with the suggested Dialog refinements.
// Renders the product component itself so triggers, v-model:visible and the
// exposed show / hide / toggle keep working; adds .ds-sg-modal and snaps the
// width to the three Dialog sizes (sm 400 · md 560 · lg 800).
import { h } from 'vue'
import '../overlays.css'

export const dialogWidth = (w) => {
  const n = Number(w)
  if (!n) return 560 // Ant default 520 → md
  return n <= 460 ? 400 : n <= 680 ? 560 : 800
}

export default (p, slots, { Orig, ref }) =>
  h(
    Orig,
    {
      ...p,
      ref,
      width: dialogWidth(p.width),
      overlayClassName: ['ds-sg-modal', p.overlayClassName].filter(Boolean).join(' '),
    },
    slots
  )
