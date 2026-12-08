// <MMenuDivider> → DsMenu divider.
import { h } from 'vue'
import '../../DsMenu.vue'

export default (p) => h('div', { class: ['ds-menu__divider', p.class], role: 'separator' })
