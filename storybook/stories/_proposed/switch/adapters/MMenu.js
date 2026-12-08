// <MMenu> → DsMenu panel (or a flat nav list for mode="inline" / "horizontal").
import { h } from 'vue'
import { MenuS } from './_menu'

export default (p, slots) => h(MenuS, { p, slots })
