// <MAlert> → <DsAlert>
import { h } from 'vue'
import DsAlert from '../../DsAlert.vue'

const TONE = { success: 'success', info: 'info', warning: 'warning', error: 'danger' }

export default (p, slots, { bool }) => {
  const banner = bool(p.banner)
  const title = banner ? null : slots.message?.()
  return h(
    DsAlert,
    {
      tone: TONE[p.type || 'success'] || 'info',
      variant: banner ? 'banner' : 'inline',
      dismissible: p.closable === undefined ? true : bool(p.closable),
      icon: p.showIcon === undefined ? true : bool(p.showIcon),
      onDismiss: p.onClose,
      class: p.class,
      style: p.style,
    },
    {
      title: title ? () => title : undefined,
      default: () => (banner ? slots.default?.() : slots.description?.()),
    }
  )
}
