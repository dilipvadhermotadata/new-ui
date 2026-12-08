// PerfectScrollbar containers (FlotoScrollView) are `overflow: hidden !important` and
// scrolled via JS, so native `behavior: 'smooth'` stalls after ~1px there; plain scrollTop
// assignment works. These helpers animate scrollTop by hand, the way PerfectScrollbar does.

const SCROLL_DURATION = 600
// `hidden` counts: PerfectScrollbar's container is overflow:hidden and scrolled via JS.
const SCROLLABLE_OVERFLOW = ['auto', 'scroll', 'hidden', 'overlay']

export function findScroller(el) {
  for (let node = el?.parentElement; node; node = node.parentElement) {
    const scrollsContent = node.scrollHeight > node.clientHeight + 1
    if (scrollsContent && SCROLLABLE_OVERFLOW.includes(getComputedStyle(node).overflowY)) {
      return node
    }
  }
  return null
}

// A scroller can only be heading to one place at a time: an animation left running while
// something else moves scrollTop would drag the scroll back off the new target.
const runningFrames = new WeakMap()

export function cancelScroll(el) {
  const frame = runningFrames.get(el)
  if (frame === undefined) return
  cancelAnimationFrame(frame)
  runningFrames.delete(el)
}

export function animateScrollTop(el, to, duration = SCROLL_DURATION) {
  cancelScroll(el)
  const from = el.scrollTop
  const delta = to - from
  if (!delta) return
  const start = performance.now()
  const step = () => {
    // Clamp to [0,1]: easing squares the progress, so an overshoot would fling scrollTop.
    const progress = Math.min(1, Math.max(0, (performance.now() - start) / duration))
    const eased = progress < 0.5 ? 2 * progress * progress : -1 + (4 - 2 * progress) * progress // easeInOutQuad
    el.scrollTop = from + delta * eased
    if (progress < 1) {
      runningFrames.set(el, requestAnimationFrame(step))
    } else {
      runningFrames.delete(el)
    }
  }
  runningFrames.set(el, requestAnimationFrame(step))
}

/** scrollIntoView({ behavior: 'smooth' }) for an element inside a FlotoScrollView. */
export function smoothScrollIntoView(el, { block = 'start', offset = 0 } = {}) {
  if (!el) return
  const scroller = findScroller(el)
  if (!scroller) {
    el.scrollIntoView({ behavior: 'smooth', block })
    return
  }
  const delta = el.getBoundingClientRect().top - scroller.getBoundingClientRect().top
  let top = scroller.scrollTop + delta - offset
  if (block === 'center') top -= (scroller.clientHeight - el.offsetHeight) / 2
  animateScrollTop(scroller, Math.max(0, top))
}
