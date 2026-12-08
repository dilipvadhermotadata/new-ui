import { onBeforeUnmount } from 'vue'

/**
 * Measures real block heights for ProseMirror content and records them as
 * `contain-intrinsic-block-size` so CSS `content-visibility: auto` has accurate
 * placeholder sizes when the browser skips off-screen rendering.
 *
 * Same IntersectionObserver pattern as useLazyVisibility (dashboard branch).
 * The show/hide decision is delegated to the browser via CSS:
 *
 *   :deep(.ProseMirror > *) {
 *     content-visibility: auto;
 *     contain-intrinsic-block-size: auto 2em;
 *   }
 *
 * `content-visibility: auto` is safer than `hidden` for editable editors —
 * the browser still allows cursor positioning and selection inside off-screen
 * blocks; it simply skips painting them until they scroll into view.
 */
export function useEditorVirtualization(getEditorDom, getScrollRoot, options = {}) {
  const { rootMargin = '400px' } = options

  let io = null
  let mo = null
  let rafId = null
  const observed = new WeakSet()

  const onIntersect = (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return
      // Record the real rendered height when the block first becomes visible.
      // `entry.boundingClientRect.height` is pre-computed — no forced reflow.
      // Once stored, `auto` in `contain-intrinsic-block-size: auto Xpx` lets
      // the browser use the cached value next time it skips the block.
      const h = entry.boundingClientRect.height
      if (h > 0) {
        entry.target.style.containIntrinsicBlockSize = `${h}px`
      }
    })
  }

  const observeBlocks = () => {
    const dom = getEditorDom?.()
    if (!dom) return

    Array.from(dom.children).forEach((el) => {
      if (observed.has(el)) return
      observed.add(el)
      io?.observe(el)
    })
  }

  // At most one observeBlocks() per animation frame — prevents rapid-fire
  // MutationObserver callbacks from iterating all children multiple times
  // per second during fast typing in large documents.
  const scheduleObserveBlocks = () => {
    if (rafId !== null) return
    rafId = requestAnimationFrame(() => {
      rafId = null
      observeBlocks()
    })
  }

  const startVirtualization = () => {
    const scrollRoot = getScrollRoot?.() || null
    const dom = getEditorDom?.()
    if (!dom) return

    io = new IntersectionObserver(onIntersect, {
      root: scrollRoot,
      rootMargin,
      threshold: 0,
    })

    observeBlocks()

    mo = new MutationObserver(scheduleObserveBlocks)
    mo.observe(dom, { childList: true })
  }

  const stopVirtualization = () => {
    if (rafId !== null) {
      cancelAnimationFrame(rafId)
      rafId = null
    }
    io?.disconnect()
    mo?.disconnect()
    io = null
    mo = null
  }

  onBeforeUnmount(stopVirtualization)

  return { startVirtualization, stopVirtualization }
}
