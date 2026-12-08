import { onBeforeUnmount, onMounted } from 'vue'

// Browsers only auto-scroll a drag selection when the pointer leaves the scroller's box.
// The conversation list extends below the viewport inside overflow:hidden ancestors, so
// the pointer never leaves it and nothing scrolls. Scroll it ourselves near the visible edge.
const EDGE_PX = 48
const MAX_STEP_PX = 28

export function useEdgeAutoScrollSelection(scrollerSelector) {
  let scroller = null
  let pointer = null
  let frame = 0

  const visibleBounds = (el) => {
    const r = el.getBoundingClientRect()
    return { top: Math.max(r.top, 0), bottom: Math.min(r.bottom, window.innerHeight) }
  }

  const stepFor = (el) => {
    const { top, bottom } = visibleBounds(el)
    if (pointer.y > bottom - EDGE_PX) {
      return Math.min(MAX_STEP_PX, pointer.y - (bottom - EDGE_PX) + 4)
    }
    if (pointer.y < top + EDGE_PX) {
      return -Math.min(MAX_STEP_PX, top + EDGE_PX - pointer.y + 4)
    }
    return 0
  }

  // Email bodies render in a shadow root, which document.getSelection() cannot see into.
  const shadowRootWithSelection = (el) =>
    [...el.querySelectorAll('*')]
      .map((n) => n.shadowRoot)
      // Safari has no ShadowRoot.getSelection(); the optional call keeps the scroll working there.
      .find((root) => root?.getSelection?.()?.rangeCount)

  // Nearest text at the pointer's row, clamped to the edge when the pointer is past the text.
  const edgeText = (root, y, downward) => {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
    let found = null
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (node.parentElement.tagName === 'STYLE') continue
      const range = document.createRange()
      range.selectNodeContents(node)
      const rects = [...range.getClientRects()]
      if (!rects.length) continue
      if (downward ? rects.at(-1).top <= y : rects[0].bottom >= y) {
        found = node
        if (!downward) break
      }
    }
    return found && { node: found, offset: downward ? found.length : 0 }
  }

  // The native focus stays put while we scroll, so move it along with the pointer.
  const extendSelection = (el, downward) => {
    const { top, bottom } = visibleBounds(el)
    const y = Math.min(Math.max(pointer.y, top + 1), bottom - 1)
    const root = shadowRootWithSelection(el)
    if (root) {
      const pos = edgeText(root, y, downward)
      if (pos) root.getSelection().extend(pos.node, pos.offset)
      return
    }
    const hit = document.caretRangeFromPoint?.(pointer.x, y)
    const sel = document.getSelection()
    if (hit && sel?.rangeCount) sel.extend(hit.startContainer, hit.startOffset)
  }

  // Fractional layout heights keep scrollTop just short of the exact end, so allow a 1px slack.
  const atLimit = (el, step) =>
    step > 0 ? el.scrollTop + el.clientHeight >= el.scrollHeight - 1 : el.scrollTop <= 0

  // Neither of these reports a scrollable overflow: the root element computes to visible, and
  // perfect-scrollbar panes (FlotoScrollView) force overflow:hidden while scrolling natively.
  const canScroll = (el) =>
    el.scrollHeight > el.clientHeight &&
    (el === document.documentElement ||
      el.classList.contains('ps') ||
      /auto|scroll/.test(getComputedStyle(el).overflowY))

  // Once the list is fully scrolled its remainder still sits below the viewport, so hand the
  // scrolling outwards; each ancestor in turn takes over as the one inside it runs out.
  const scrollTarget = (el, step) => {
    for (let node = el; node; node = node.parentElement) {
      if (canScroll(node) && !atLimit(node, step)) return node
    }
    return null
  }

  const tick = () => {
    frame = 0
    if (!scroller || !pointer) return
    const step = stepFor(scroller)
    if (!step) return
    const target = scrollTarget(scroller, step)
    if (!target) return
    // Container has scroll-behavior: smooth; instant scrollBy keeps the per-frame step exact.
    target.scrollBy({ top: step, behavior: 'instant' })
    // Re-check the whole chain: this target running out just means the next one takes over.
    if (!scrollTarget(scroller, step)) return
    extendSelection(scroller, step > 0)
    frame = requestAnimationFrame(tick)
  }

  const stop = () => {
    scroller = null
    pointer = null
    cancelAnimationFrame(frame)
    frame = 0
  }

  const onMouseDown = (event) => {
    if (event.button !== 0) return
    const el = event.target.closest?.(scrollerSelector) ?? null
    // Clicks on the native scrollbar belong to the scroll thumb, not to a text selection.
    const onScrollbar = event.target === el && event.offsetX >= el.clientWidth
    scroller = onScrollbar ? null : el
  }

  const onMouseMove = (event) => {
    if (!scroller || !(event.buttons & 1)) return
    pointer = { x: event.clientX, y: event.clientY }
    if (!frame) frame = requestAnimationFrame(tick)
  }

  onMounted(() => {
    document.addEventListener('mousedown', onMouseDown)
    document.addEventListener('mousemove', onMouseMove, { passive: true })
    document.addEventListener('mouseup', stop)
  })

  onBeforeUnmount(() => {
    document.removeEventListener('mousedown', onMouseDown)
    document.removeEventListener('mousemove', onMouseMove)
    document.removeEventListener('mouseup', stop)
    stop()
  })
}
