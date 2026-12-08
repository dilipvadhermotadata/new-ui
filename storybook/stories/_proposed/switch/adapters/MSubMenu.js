// <MSubMenu> → a collapsible group inside the DsMenu panel (open by default).
import { h } from 'vue'
import { SubMenuS } from './_menu'

export default (p, slots) => h(SubMenuS, { p, slots })
