/**
 * `v-floto-popup-scroll` — make Ant Design overlays (popovers / select
 * dropdowns / tree-select dropdowns / date pickers) appear to live inside an
 * independently-scrollable container, when in reality they're mounted at
 * `document.body` to avoid being clipped by the container's `overflow`.
 *
 * Why this exists: Ant Design Vue's positioning engine (`vc-align`) does not
 * listen to scroll events on the trigger's ancestors. So when the container
 * scrolls, the popup floats stuck in viewport coordinates. This directive
 * picks up the slack: every frame the container scrolls, it
 *   1. Shifts each open overlay's inline `top` by the same delta, so the
 *      overlay tracks its trigger pixel-for-pixel.
 *   2. Applies `clip-path: inset(top 0 bottom 0)` so the overlay visually
 *      clips to the container's scroll viewport — slides under sticky
 *      headers above and past the bottom of the scroll area.
 *
 * Usage:
 *   <FlotoScrollView v-floto-popup-scroll class="sidebar-content">
 *     ...pickers...
 *   </FlotoScrollView>
 *
 * The directive attaches to the scroll element directly. Every overlay in the
 * app shares the same `.m-overlay` marker and is portaled to `document.body`,
 * so there's no DOM parent/child link back to its trigger — a plain geometry
 * check (e.g. "does the popup's rect overlap the sidebar's rect") is not
 * enough: a popup triggered from outside the sidebar (e.g. a header dropdown
 * sitting directly above it) can occupy the exact same screen region and
 * would get dragged around too. Instead, ownership is decided AT SCROLL TIME
 * from the last user interaction: a document-level pointerdown/focusin tracker
 * "arms" the container when the interaction lands inside it (or inside any
 * open overlay — a popup's own search box is body-mounted), and disarms it
 * when the interaction lands anywhere else. When the container scrolls, any
 * visible overlay is owned iff the container is armed (or was owned before).
 * There is deliberately NO timing window: opening a popup here can take
 * hundreds of ms (closing a tree picker + focus restore + heavy re-render
 * before the popup mounts), so any "claim within N frames of the click"
 * scheme is a race that eventually loses. At scroll time the popup
 * necessarily exists, and "who was interacted with last" is unambiguous.
 *
 * Overlays mounted INSIDE the scroll container (tree pickers anchor to the
 * nearest .ps — see _base-tree-picker's popupContainer) already move natively
 * with the content and are never shifted.
 *
 * Known ceiling: a hover tooltip anchored OUTSIDE the container, kept visible
 * while the armed container scrolls, would be mis-claimed. Hover tooltips are
 * transient and vanish on the next mouse move, so this is accepted.
 *
 * Implementation notes:
 *   - Listener is registered with `{ capture: true }` because scroll events
 *     don't bubble, and PerfectScrollbar pins `overflow: hidden !important`
 *     on `.ps`, so native scroll events may not fire reliably on the bubble
 *     path. The PerfectScrollbar-specific `ps-scroll-y` event is also bound
 *     as a fallback.
 *   - Delta computation runs inside requestAnimationFrame: if multiple
 *     scroll events fire in one frame, reading `scrollTop` inside rAF
 *     captures the total delta exactly once per frame.
 *   - On unmount all listeners are removed and any pending rAF cancelled.
 */

// Overlays (popover / select & tree-select dropdown / date-picker panel) are
// tagged with the stable, library-owned `m-overlay` class by the M wrapper
// components — see `@ui/composables/overlayClass.js`. Target THAT class, never
// Ant Design's internal `.ant-popover` / `.ant-select-dropdown` / … names:
// those are implementation details that can be renamed on any version bump and
// would silently break this directive.
const POPUP_SELECTOR = '.m-overlay'

// An overlay is "open" when it's actually laid out in the document.
// `offsetParent === null` covers `display:none` (and detached) elements; the
// width check guards zero-box cases. This replaces the old
// `:not(.ant-*-hidden)` filters, which relied on Ant's internal class names.
const isVisible = (el) => el.offsetParent !== null && el.getBoundingClientRect().width > 0

function createController(scrollEl) {
  let lastScrollTop = scrollEl.scrollTop || 0
  let rafId = null
  let armed = false
  const ownedPopups = new WeakSet()

  // Arm on interaction inside the container; keep state on interaction inside
  // any overlay (clicking a popup's search box must not orphan the popup);
  // disarm on interaction anywhere else. Runs on document so an outside click
  // (e.g. the header "⋮" menu trigger) disarms BEFORE its own popup opens.
  const onInteract = (event) => {
    const target = event.target
    if (!(target instanceof Element)) return
    if (scrollEl.contains(target)) {
      armed = true
    } else if (!target.closest(POPUP_SELECTOR)) {
      armed = false
    }
  }

  const updateOpenPopups = (delta) => {
    if (!delta) return
    const popups = document.querySelectorAll(POPUP_SELECTOR)
    popups.forEach((popup) => {
      // Skip overlays that aren't currently laid out (closed/destroyed).
      if (!isVisible(popup)) return
      // Overlays mounted INSIDE the scroll container (tree pickers anchor to
      // the nearest .ps — see _base-tree-picker's popupContainer) move
      // natively with the content; shifting them too would double-compensate
      // and drift them off their field.
      if (scrollEl.contains(popup)) return

      if (!ownedPopups.has(popup)) {
        // A visible overlay while this container is armed was opened from it.
        if (!armed) return
        ownedPopups.add(popup)
      }

      const currentTop = parseFloat(popup.style.top) || 0
      popup.style.top = `${currentTop - delta}px`
    })
  }

  const onScroll = () => {
    if (rafId !== null) return
    rafId = requestAnimationFrame(() => {
      rafId = null
      const next = scrollEl.scrollTop
      const delta = next - lastScrollTop
      lastScrollTop = next
      updateOpenPopups(delta)
    })
  }

  scrollEl.addEventListener('scroll', onScroll, { capture: true, passive: true })
  scrollEl.addEventListener('ps-scroll-y', onScroll, { capture: true, passive: true })
  document.addEventListener('pointerdown', onInteract, { capture: true })
  document.addEventListener('focusin', onInteract, { capture: true })

  return () => {
    if (rafId !== null) {
      cancelAnimationFrame(rafId)
      rafId = null
    }
    scrollEl.removeEventListener('scroll', onScroll, { capture: true })
    scrollEl.removeEventListener('ps-scroll-y', onScroll, { capture: true })
    document.removeEventListener('pointerdown', onInteract, { capture: true })
    document.removeEventListener('focusin', onInteract, { capture: true })
  }
}

// On <FlotoScrollView> the directive lands on the outer wrapper, which never
// scrolls — the PerfectScrollbar child does. Reading scrollTop off the wrapper
// yields a constant 0, so every delta is 0 and overlays never track.
const resolveScrollEl = (el) => el.querySelector('.ps-container, .ps') || el

export const flotoPopupScroll = {
  mounted(el) {
    el.__flotoPopupScrollCleanup = createController(resolveScrollEl(el))
  },
  beforeUnmount(el) {
    if (el.__flotoPopupScrollCleanup) {
      el.__flotoPopupScrollCleanup()
      delete el.__flotoPopupScrollCleanup
    }
  },
}

export default flotoPopupScroll
