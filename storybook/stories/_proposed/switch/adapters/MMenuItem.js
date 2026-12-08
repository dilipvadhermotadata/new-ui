// <MMenuItem key> → a DsMenu item with the product's own content.
import { h, getCurrentInstance } from 'vue'
import { MenuItemS } from './_menu'

// The adapter runs inside the switch wrapper's render, so the wrapper's vnode carries the item key.
export default (p, slots) => h(MenuItemS, { p, slots, itemKey: getCurrentInstance()?.vnode.key ?? p.eventKey ?? null })
