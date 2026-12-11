// ConfirmDialog (molecule) for CODE SUGGESTED: the product's confirm(options, type) service,
// built only from our parts: Dialog (variant="confirm": frame) + Icon (type) + Text (title,
// message) + Button (Cancel, OK).
// Same options and the same Promise as @ui/services confirm():
//   title ("Are you sure?"), message, okText ("Yes"), cancelText ("No"),
//   okType  danger (light red Button: secondary + danger tone) | primary | default
//   type    confirm | info | success | warning | error   (the icon: ! warning · i info · ✓ success · ✕ error)
//   onOk / onCancel callbacks: then it resolves at once, like the product.
// Resolves on OK, rejects with Error('cancelled') on Cancel or Esc.
// On open the dialog itself takes focus, so neither button looks highlighted; Tab reaches both.
import { h, render, nextTick } from 'vue'
import DsDialog from './DsDialog.vue'
import DsButton from './DsButton.vue'
import DsText from './DsText.vue'

// Icon by dialog type, drawn with our Icon and its tones (same meaning as the product's icons)
const ICON = { confirm: ['circle-alert', 'warning'], warning: ['circle-alert', 'warning'], info: ['info', 'primary'], success: ['circle-check', 'success'], error: ['circle-x', 'danger'] }

/** The app context of the Vue app already on the page (Storybook mounts one per story). */
const appContext = () => {
  for (const el of document.querySelectorAll('#storybook-root, #storybook-docs, [data-v-app]')) if (el.__vue_app__) return el.__vue_app__._context
  return null
}

const open = new Set()
/** Close every open ConfirmDialog (Storybook: between stories). */
export const destroyAllDsConfirm = () => [...open].forEach((c) => c(false))

export function dsConfirm(options = {}, type = 'confirm') {
  const { title = 'Are you sure?', message, okText = 'Yes', cancelText = 'No', okType = 'danger', onOk, onCancel } = options
  const host = document.createElement('div')
  host.className = 'ds-confirm-dialog'
  document.body.appendChild(host)

  let settle
  const done = new Promise((resolve, reject) => (settle = { resolve, reject }))
  const close = (ok) => {
    if (!open.has(close)) return
    open.delete(close)
    document.removeEventListener('keydown', onKey, true)
    render(null, host)
    host.remove()
    if (ok) { onOk?.(); settle.resolve() } else { onCancel?.(); settle.reject(new Error('cancelled')) }
  }
  const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(false) } }

  const okButton = okType === 'primary' ? { variant: 'primary' } : okType === 'danger' ? { variant: 'secondary', tone: 'danger' } : { variant: 'secondary' }
  // Rendered inside the page's own Vue app (its registered components, e.g. the icon set),
  // like the product's confirm() service.
  const vnode = h(
      DsDialog, { variant: 'confirm', title, size: 'sm', icon: ICON[type]?.[0] || ICON.confirm[0], iconTone: ICON[type]?.[1] || 'warning', inline: false }, {
        default: () => (message ? h(DsText, { as: 'p', variant: 'base', class: 'ds-confirm-dialog__msg' }, () => message) : null),
        footer: () => [
          h(DsButton, { variant: 'secondary', onClick: () => close(false) }, () => cancelText),
          h(DsButton, { ...okButton, onClick: () => close(true) }, () => okText),
        ],
      })
  vnode.appContext = appContext()
  render(vnode, host)
  open.add(close)
  document.addEventListener('keydown', onKey, true)
  nextTick(() => { const d = host.querySelector('.ds-dialog'); d?.setAttribute('tabindex', '-1'); d?.focus({ preventScroll: true }) })

  if (onOk || onCancel) return Promise.resolve({ destroy: () => close(false) })
  return done
}
