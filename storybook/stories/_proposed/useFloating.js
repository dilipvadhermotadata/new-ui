// Shared placement for every floating panel (select list, date panel, …).
//
// The panel is teleported to <body> and positioned `fixed` next to its anchor,
// so no table cell, card, preview frame or `overflow: hidden` parent can clip it.
// It opens below the anchor and flips above when there is not enough room below,
// stays inside the viewport, and follows the anchor on scroll and resize.
//
//   const { style } = useFloating(anchorRef, panelRef, isOpen, { matchWidth: true, onClose: () => (open.value = false) })
//   <Teleport to="body" :disabled="static"><div ref="panelRef" :style="style">…</div></Teleport>
import { ref, watch, nextTick, onBeforeUnmount } from 'vue'

const GAP = 4
// Only one floating panel is open at a time: opening one closes the one before it.
let closeCurrent = null
const EDGE = 8

export function useFloating(anchor, panel, open, { matchWidth = false, align = 'start', onClose } = {}) {
  const style = ref({ position: 'fixed', top: '0px', left: '0px', zIndex: 2000, visibility: 'hidden' })
  const placement = ref('bottom')
  let natural = 0 // panel height at its own size, measured once per opening

  const update = (e) => {
    if (e?.type === 'scroll' && (panel.value?.$el ?? panel.value)?.contains?.(e.target)) return // scrolling the list itself
    const a = anchor.value?.$el ?? anchor.value
    const p = panel.value?.$el ?? panel.value
    if (!a || !p) return
    const r = a.getBoundingClientRect()
    const vw = window.innerWidth
    const vh = window.innerHeight
    const h = natural || p.offsetHeight
    const w = p.offsetWidth // includes the menu min-width
    const below = vh - r.bottom - GAP - EDGE
    const above = r.top - GAP - EDGE
    const up = h > below && above > below
    placement.value = up ? 'top' : 'bottom'
    const room = Math.floor(up ? above : below)
    const fit = Math.min(h, Math.max(120, room)) // shrink (and scroll) only when it does not fit
    let top = up ? r.top - GAP - fit : r.bottom + GAP
    top = Math.max(EDGE, Math.min(top, vh - EDGE - fit))
    let left = align === 'end' ? r.right - w : r.left
    left = Math.max(EDGE, Math.min(left, vw - EDGE - w))
    style.value = {
      position: 'fixed',
      top: `${Math.round(top)}px`,
      left: `${Math.round(left)}px`,
      ...(matchWidth ? { width: `${Math.round(r.width)}px` } : {}),
      ...(fit < h ? { maxHeight: `${fit}px`, overflow: 'auto' } : {}),
      zIndex: 2000,
    }
  }

  const listen = (on) => {
    const fn = on ? 'addEventListener' : 'removeEventListener'
    window[fn]('scroll', update, true)
    window[fn]('resize', update)
  }

  watch(open, async (v) => {
    listen(false)
    if (!v) { if (closeCurrent === onClose) closeCurrent = null; return }
    if (closeCurrent && closeCurrent !== onClose) closeCurrent()
    closeCurrent = onClose || null
    // measure at natural size first, out of sight
    style.value = { position: 'fixed', top: '0px', left: '-9999px', zIndex: 2000, visibility: 'hidden', ...(matchWidth && anchor.value ? { width: `${(anchor.value.$el ?? anchor.value).getBoundingClientRect().width}px` } : {}) }
    await nextTick()
    natural = (panel.value?.$el ?? panel.value)?.offsetHeight || 0
    update()
    listen(true)
  }, { immediate: true })

  onBeforeUnmount(() => { listen(false); if (closeCurrent === onClose) closeCurrent = null })
  return { style, placement, update }
}
