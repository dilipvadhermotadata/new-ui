// <MCollapsePanel> → Accordion item. The panel key is the vnode key (as in Ant), else the header.
import { h, getCurrentInstance } from 'vue'
import { AccordionPanel } from '../parts/accordion'

export default (p, slots, { bool }) => {
  const vkey = getCurrentInstance()?.vnode.key
  return h(
    AccordionPanel,
    {
      panelKey: vkey ?? p.panelKey ?? p.header,
      header: p.header,
      disabled: p.collapsible === 'disabled' || bool(p.disabled),
      showArrow: p.showArrow === undefined ? true : bool(p.showArrow),
      class: p.class,
      style: p.style,
    },
    { default: slots.default, ...(slots.header ? { header: slots.header } : {}), ...(slots.extra ? { extra: slots.extra } : {}) }
  )
}
