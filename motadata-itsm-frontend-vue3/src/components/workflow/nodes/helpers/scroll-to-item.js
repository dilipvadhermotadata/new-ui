import { nextTick } from 'vue'

const SCROLL_DURATION = 600
// Breathing room above the item's header pill so it isn't flush against the top edge.
const TOP_GAP = 8

// The node drawer scrolls inside a PerfectScrollbar container, whose `overflow: hidden
// !important` box ignores native smooth scrolling — scrollIntoView/scrollTo with
// behavior:'smooth' stalls after ~1px, though plain scrollTop assignment works. So
// resolve the real scroll container and animate its scrollTop ourselves, the way
// PerfectScrollbar does internally.
// `hidden` counts: PerfectScrollbar's container is overflow:hidden and scrolled via JS.
const SCROLLABLE_OVERFLOW = ['auto', 'scroll', 'hidden', 'overlay']

function findScroller(el) {
  for (let node = el.parentElement; node; node = node.parentElement) {
    const scrollsContent = node.scrollHeight > node.clientHeight + 1
    if (scrollsContent && SCROLLABLE_OVERFLOW.includes(getComputedStyle(node).overflowY)) {
      return node
    }
  }
  return null
}

// A scroller can only be heading to one place at a time. An animation left running while
// something else moves scrollTop keeps writing its own path every frame and drags the
// scroll back off the new target, so every new scroll position supersedes the last.
const runningFrames = new WeakMap()

function cancelScroll(el) {
  const frame = runningFrames.get(el)
  if (frame === undefined) return
  cancelAnimationFrame(frame)
  runningFrames.delete(el)
}

function animateScrollTop(el, to, duration = SCROLL_DURATION) {
  cancelScroll(el)
  const from = el.scrollTop
  const delta = to - from
  if (!delta) return
  const start = performance.now()
  const step = () => {
    // Clamp to [0,1]: easing squares the progress, so an out-of-range value would send
    // scrollTop wildly past the target.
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

// Once a container has been scrolled, it never reports a scrollHeight smaller than
// scrollTop + clientHeight, so it overstates its height after content shrinks. Its
// children are never scrolled themselves, so they still measure honestly.
function contentHeight(scroller) {
  let height = 0
  for (const child of scroller.children) {
    if (getComputedStyle(child).position === 'absolute') continue // PerfectScrollbar rails
    height = Math.max(height, child.offsetTop + child.scrollHeight)
  }
  return height
}

// Removing an item shrinks the content, but the drawer's scroll position stays put and
// the container keeps its scroll area padded out to match — stranding the user in blank
// space where the removed item used to be. Pull the scroll back to the real end of the
// content. Instant, not animated: this mirrors what a native scroll container does on
// its own when content shrinks.
export async function clampWorkflowScroll(container) {
  if (!container) return
  await nextTick()
  const scroller = findScroller(container)
  if (!scroller) return
  // Removing during a duplicate's scroll animation leaves it aiming at an offset the
  // shrunken content no longer has; it would undo this clamp on its next frame.
  cancelScroll(scroller)
  const maxScroll = Math.max(0, contentHeight(scroller) - scroller.clientHeight)
  if (scroller.scrollTop > maxScroll) scroller.scrollTop = maxScroll
}

// A duplicated branch/stage/condition group is inserted below its original and usually
// lands outside the drawer's viewport, so the user can't tell anything happened. Bring
// the new item into view once it renders. Items opt in by carrying `data-wf-item="<id>"`
// on their wrapper element.
export async function scrollToWorkflowItem(container, id) {
  if (!container || !id) return
  await nextTick()
  const el = container.querySelector(`[data-wf-item="${id}"]`)
  if (!el) return
  const scroller = findScroller(el)
  if (!scroller) return
  const offset = el.getBoundingClientRect().top - scroller.getBoundingClientRect().top
  animateScrollTop(scroller, Math.max(0, scroller.scrollTop + offset - TOP_GAP))
}
