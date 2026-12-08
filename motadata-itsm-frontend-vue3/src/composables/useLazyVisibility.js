import { ref, onMounted, onBeforeUnmount, inject, watch } from 'vue'
import Bus from '@utils/emitter'

/**
 * A screenful of tiles crosses the band in the same frame — on first paint, on a scroll
 * jump, and on every refresh, which re-arms all of them at once. Releasing them together
 * puts every fetch, series build and chart render in one task, and the board freezes
 * exactly while it is loading. They are handed out a couple per frame instead: the work
 * spreads over frames, and a main thread already busy drawing a chart delays the next
 * frame on its own, so the hand-out slows down precisely when it needs to.
 */
const RELEASE_PER_FRAME = 2
const releaseQueue = []
// a flag, not the frame id: the id is only assigned after rAF returns, so a callback that
// runs synchronously would leave a stale id behind and every later frame would be skipped
let releaseScheduled = false

const scheduleRelease = () => {
  if (releaseScheduled) return
  releaseScheduled = true
  requestAnimationFrame(drainReleaseQueue)
}

function drainReleaseQueue() {
  releaseScheduled = false
  for (let i = 0; i < RELEASE_PER_FRAME && releaseQueue.length; i += 1) {
    releaseQueue.shift()()
  }
  if (releaseQueue.length) scheduleRelease()
}

const queueRelease = (release) => {
  releaseQueue.push(release)
  scheduleRelease()
}

const dropRelease = (release) => {
  const index = releaseQueue.indexOf(release)
  if (index >= 0) releaseQueue.splice(index, 1)
}

export function useLazyVisibility(elementRef, options = {}) {
  const { rootMargin = '150px', threshold = 0, once = true } = options
  const getLazyRoot = inject('getLazyScrollRoot', () => null)
  const refreshToken = inject('lazyRefreshToken', null)

  const isVisible = ref(false)
  const hasBeenVisible = ref(false)
  let observer = null
  let rafId1 = null
  let rafId2 = null
  let queuedRelease = null

  const cleanup = () => {
    if (queuedRelease) {
      dropRelease(queuedRelease)
      queuedRelease = null
    }
    if (observer) {
      observer.disconnect()
      observer = null
    }
    if (rafId1) cancelAnimationFrame(rafId1)
    if (rafId2) cancelAnimationFrame(rafId2)
    rafId1 = null
    rafId2 = null
  }

  const startObserving = () => {
    cleanup()

    if (typeof IntersectionObserver === 'undefined') {
      isVisible.value = true
      hasBeenVisible.value = true
      return
    }

    // Double-RAF: wait two paint frames so layout libraries (e.g. vue-grid-layout)
    // have committed their JS-computed transforms before we start observing.
    // Without this, every item is still stacked at (0,0) when the observer fires
    // its initial callback, marking ALL items as intersecting at once.
    rafId1 = requestAnimationFrame(() => {
      rafId2 = requestAnimationFrame(() => {
        if (!elementRef.value) return

        const root = getLazyRoot() || null

        const release = () => {
          queuedRelease = null
          isVisible.value = true
          hasBeenVisible.value = true
          if (once) cleanup()
        }

        observer = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting) {
                // already waiting for its frame, or already released — either way it must
                // not be queued twice
                if (!queuedRelease && !isVisible.value) {
                  queuedRelease = release
                  queueRelease(release)
                }
              } else if (!once) {
                // still queued: it left the band before its turn came up, so it never costs
                // a fetch at all
                if (queuedRelease) {
                  dropRelease(queuedRelease)
                  queuedRelease = null
                }
                isVisible.value = false
              }
            })
          },
          { root, rootMargin, threshold }
        )

        observer.observe(elementRef.value)
      })
    })
  }

  onMounted(startObserving)

  // Export needs every widget rendered, not just the on-screen ones. Force visibility
  // so each renderer's hasBeenVisible watcher fetches its data before the screenshot.
  const forceVisibleForExport = () => {
    isVisible.value = true
    hasBeenVisible.value = true
    cleanup()
  }
  Bus.on('widgets:export', forceVisibleForExport)

  // Refresh: reset visibility and re-arm the observer instead of remounting the grid.
  // Because the GridItems keep their already-committed transforms (no remount), the
  // observer's initial callback reports only the items truly in the viewport — so a
  // refresh reloads just the visible widgets, while off-screen widgets fall back to
  // their lazy skeleton and reload when scrolled into view. Remounting (the old
  // approach) restacked every item at (0,0) and made the observer flag ALL of them
  // as intersecting whenever the scroll was near the top, fetching the whole dashboard.
  if (refreshToken) {
    watch(refreshToken, () => {
      isVisible.value = false
      hasBeenVisible.value = false
      startObserving()
    })
  }

  onBeforeUnmount(() => {
    Bus.off('widgets:export', forceVisibleForExport)
    cleanup()
  })

  return { isVisible, hasBeenVisible }
}
