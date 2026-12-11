// Shared placement for every floating panel (select list, date panel, confirm bubble, …).
//
// The panel is teleported to <body> and positioned `fixed` next to its anchor,
// so no table cell, card, preview frame or `overflow: hidden` parent can clip it.
// It opens on the side it is asked to (default: below, aligned to the start) and
// flips to the opposite side when there is not enough room; it stays inside the
// viewport and follows the anchor on scroll and resize. Only one panel is open at
// a time: opening one closes the one before it.
//
//   const { style } = useFloating(anchorRef, panelRef, isOpen, {
//     placement: 'bottom-start',   // top | bottom | left | right, each -start | -end | (center); or a getter
//     matchWidth: true,            // select lists: as wide as the field
//     onClose: () => (open.value = false),
//     nested: true,                // a submenu: opening it does not close the panel it belongs to
//   })
//   <Teleport to="body" :disabled="static"><div ref="panelRef" :style="style">…</div></Teleport>
import { ref, watch, nextTick, onBeforeUnmount } from 'vue'

const GAP = 4
const EDGE = 8
const OPPOSITE = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' }
let closeCurrent = null

/** Ant placement names (topLeft, rightBottom …) → side-align ("top-start", "right-end"). */
export const fromAnt = (p = 'bottomLeft') => {
  const m = /^(top|bottom|left|right)(Left|Right|Top|Bottom)?$/.exec(p)
  if (!m) return 'bottom-start'
  const [, side, a] = m
  if (!a) return side
  return `${side}-${a === 'Left' || a === 'Top' ? 'start' : 'end'}`
}

export function useFloating(anchor, panel, open, { matchWidth = false, align, placement = 'bottom-start', onClose, nested = false } = {}) {
  const style = ref({ position: 'fixed', top: '0px', left: '0px', zIndex: 2000, visibility: 'hidden' })
  const side = ref('bottom')
  let natural = { w: 0, h: 0 } // panel size at its own size, measured once per opening
  const el = (r) => r.value?.$el ?? r.value
  const wanted = () => {
    const p = typeof placement === 'function' ? placement() : placement
    const [s, a = 'center'] = String(p || 'bottom-start').split('-')
    return { s: OPPOSITE[s] ? s : 'bottom', a: align || a }
  }

  const update = (e) => {
    if (e?.type === 'scroll' && el(panel)?.contains?.(e.target)) return // scrolling the list itself
    const a = el(anchor)
    const p = el(panel)
    if (!a || !p) return
    const r = a.getBoundingClientRect()
    const vw = window.innerWidth
    const vh = window.innerHeight
    const h = natural.h || p.offsetHeight
    const w = matchWidth ? Math.max(r.width, natural.w) : natural.w || p.offsetWidth
    const room = {
      bottom: vh - r.bottom - GAP - EDGE,
      top: r.top - GAP - EDGE,
      right: vw - r.right - GAP - EDGE,
      left: r.left - GAP - EDGE,
    }
    const { s: want, a: al } = wanted()
    const need = want === 'top' || want === 'bottom' ? h : w
    const s = need > room[want] && room[OPPOSITE[want]] > room[want] ? OPPOSITE[want] : want
    side.value = s
    const vertical = s === 'top' || s === 'bottom'
    // Vertical sides may shorten the panel (it scrolls inside); horizontal sides keep its size.
    const fit = vertical ? Math.min(h, Math.max(120, Math.floor(room[s]))) : h
    let top
    let left
    if (vertical) {
      top = s === 'bottom' ? r.bottom + GAP : r.top - GAP - fit
      left = al === 'start' ? r.left : al === 'end' ? r.right - w : r.left + r.width / 2 - w / 2
    } else {
      left = s === 'right' ? r.right + GAP : r.left - GAP - w
      top = al === 'start' ? r.top : al === 'end' ? r.bottom - fit : r.top + r.height / 2 - fit / 2
    }
    top = Math.max(EDGE, Math.min(top, vh - EDGE - fit))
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
    if (!v) { if (!nested && closeCurrent === onClose) closeCurrent = null; return }
    if (!nested) {
      if (closeCurrent && closeCurrent !== onClose) closeCurrent()
      closeCurrent = onClose || null
    }
    // measure at natural size first, out of sight
    style.value = { position: 'fixed', top: '0px', left: '-9999px', zIndex: 2000, visibility: 'hidden', ...(matchWidth && el(anchor) ? { width: `${el(anchor).getBoundingClientRect().width}px` } : {}) }
    await nextTick()
    natural = { w: el(panel)?.offsetWidth || 0, h: el(panel)?.offsetHeight || 0 }
    update()
    listen(true)
  }, { immediate: true })
  if (typeof placement === 'function') watch(placement, () => open.value && update())

  onBeforeUnmount(() => { listen(false); if (!nested && closeCurrent === onClose) closeCurrent = null })
  return { style, side, update }
}
