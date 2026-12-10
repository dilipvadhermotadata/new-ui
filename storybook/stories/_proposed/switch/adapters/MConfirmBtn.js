// <MConfirmBtn> (and FlotoDeleteBtn, which wraps it) → our ConfirmBubble (DsConfirm):
// Icon + Text + Button from our library, placed by useFloating. Every product prop maps
// across, so the Playground controls (placement, texts, okType, overlayStyle) keep working.
import { h } from 'vue'
import DsConfirm from '../../DsConfirm.vue'

const TONE = { danger: 'danger', primary: 'primary', default: 'default' }

export default (p, slots, { bool }) => {
  const s = {}
  if (slots.default) s.default = slots.default
  if (slots.title) s.title = slots.title
  if (slots.icon) s.icon = slots.icon
  return h(
    DsConfirm,
    {
      placement: p.placement || 'rightBottom',
      confirmText: p.okText ?? 'Yes',
      cancelText: p.cancelText ?? 'Cancel',
      tone: TONE[p.okType] || 'danger',
      panelStyle: p.overlayStyle,
      disabled: bool(p.disabled),
      onConfirm: p.onConfirm,
      onCancel: p.onCancel,
      onShow: p.onShow,
      onHide: p.onHide,
      class: p.class,
      style: p.style,
    },
    s
  )
}
