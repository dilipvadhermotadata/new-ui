// <MDrawer> → the product drawer with the suggested Drawer refinements.
// Renders the product component itself (trigger slot, open, @close, exposed
// methods keep working); adds .ds-sg-drawer and snaps side drawers to the three
// Drawer widths (sm 480 · md 720 · lg 960) instead of percentages.
import { h } from 'vue'
import '../overlays.css'

const REF_VIEWPORT = 1440 // width a percentage is measured against

export const drawerWidth = (w) => {
  let px = 648 // product default 45%
  if (typeof w === 'string' && w.trim().endsWith('%')) px = (parseFloat(w) / 100) * REF_VIEWPORT
  else if (w != null && w !== '' && !Number.isNaN(Number(String(w).replace('px', '')))) px = Number(String(w).replace('px', ''))
  return px <= 560 ? 480 : px <= 840 ? 720 : 960
}

export default (p, slots, { Orig, ref }) => {
  const side = !p.placement || p.placement === 'right' || p.placement === 'left'
  return h(
    Orig,
    {
      ...p,
      ref,
      ...(side ? { width: drawerWidth(p.width) } : {}),
      rootClassName: ['ds-sg-drawer', p.rootClassName].filter(Boolean).join(' '),
    },
    slots
  )
}
