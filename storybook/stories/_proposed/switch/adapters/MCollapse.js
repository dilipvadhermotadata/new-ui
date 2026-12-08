// <MCollapse> → Accordion (bordered or flush). Keeps accordion / activeKey / v-model:activeKey.
import { h } from 'vue'
import { AccordionGroup } from '../parts/accordion'

export default (p, slots, { bool }) =>
  h(
    AccordionGroup,
    {
      accordion: p.accordion === undefined ? true : bool(p.accordion),
      bordered: p.bordered === undefined ? true : bool(p.bordered),
      activeKey: p.activeKey,
      defaultActiveKey: p.defaultActiveKey,
      'onUpdate:activeKey': p['onUpdate:activeKey'],
      onChange: p.onChange,
      class: p.class,
      style: p.style,
    },
    { default: slots.default }
  )
