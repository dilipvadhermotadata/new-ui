// <MMenuItemGroup title> → DsMenu group label followed by its items.
import { h, Fragment } from 'vue'
import '../../DsMenu.vue'

export default (p, slots) =>
  h(Fragment, null, [
    h('div', { class: 'ds-menu__group', role: 'presentation' }, slots.title ? slots.title() : p.title),
    slots.default?.(),
  ])
