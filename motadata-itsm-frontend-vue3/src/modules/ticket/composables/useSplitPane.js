import { ref, watch, onUnmounted } from 'vue'

const MIN_PANEL_WIDTH = 400
// Leave enough of the list visible for the overlay to read as a panel over it
// rather than a full takeover — that is what `panelMaximized` is for.
const MIN_LIST_VISIBLE = 280

// A share of the viewport, not a fixed px: 1080px was only ~half of a 1920px screen.
const DEFAULT_PANEL_RATIO = 0.75

function defaultPanelWidth() {
  const viewport = window.innerWidth
  return Math.max(
    MIN_PANEL_WIDTH,
    Math.min(Math.round(viewport * DEFAULT_PANEL_RATIO), viewport - MIN_LIST_VISIBLE)
  )
}

// Full/half, half width and minimized persist so a refresh returns the panel as
// it was left; sessionStorage (like useOpenPanels) since this is per-tab state.
// Keyed per portal: the technician and requester panels remember their own view.
const VIEW_STORAGE_KEY = 'detail-split-view:view'

function viewStorageKey(portal) {
  return portal ? `${VIEW_STORAGE_KEY}:${portal}` : VIEW_STORAGE_KEY
}

function readPersistedView(defaultWidth, storageKey) {
  // First open of a session is the small view; a deep link still maximizes
  // itself (DetailSplitView), since there is no list beneath it.
  const fallback = { width: defaultWidth, maximized: false, minimized: false }
  try {
    const parsed = JSON.parse(sessionStorage.getItem(storageKey) || 'null')
    if (!parsed) return fallback
    return {
      width:
        typeof parsed.width === 'number' && parsed.width >= MIN_PANEL_WIDTH
          ? parsed.width
          : defaultWidth,
      maximized: typeof parsed.maximized === 'boolean' ? parsed.maximized : false,
      minimized: parsed.minimized === true,
    }
  } catch {
    return fallback
  }
}

/**
 * Sizing for the detail overlay.
 *
 * The panel is an overlay pinned to the right edge, so what is tracked is the
 * PANEL's own width — the list underneath keeps its full width and is simply
 * covered. (This used to track the list column's width instead, back when the
 * two sat side by side and the list was squeezed to make room.)
 *
 * @param {number} [defaultWidth] panel width in the resizable "small" view; 75% of the viewport
 * @param {string} [portal] a PANEL_PORTALS value; scopes the persisted view
 */
export function useSplitPane(defaultWidth = defaultPanelWidth(), portal) {
  const storageKey = viewStorageKey(portal)
  const restoredView = readPersistedView(defaultWidth, storageKey)
  const panelWidth = ref(restoredView.width)
  const panelMinimized = ref(restoredView.minimized)
  // The user's last full/small choice comes back (see readPersistedView).
  const panelMaximized = ref(restoredView.maximized)

  watch([panelWidth, panelMaximized, panelMinimized], () => {
    try {
      sessionStorage.setItem(
        storageKey,
        JSON.stringify({
          width: panelWidth.value,
          maximized: panelMaximized.value,
          minimized: panelMinimized.value,
        })
      )
    } catch {
      /* storage full / unavailable — the panel just won't remember its size */
    }
  })

  let isResizing = false
  let startX = 0
  let startW = 0
  // Set when the drag begins from the maximized state. Then the edge tracks the
  // cursor position directly (see onMove) instead of applying a delta: coming
  // from full width, the delta model + the MIN_LIST_VISIBLE cap would snap the
  // panel straight to the windowed max on the first pixel of movement. Position
  // tracking makes a little drag a little shrink, revealing the list smoothly.
  let positionMode = false

  function clamp(width) {
    return Math.max(MIN_PANEL_WIDTH, Math.min(width, window.innerWidth - MIN_LIST_VISIBLE))
  }

  function startResize(e, fromMaximized = false) {
    isResizing = true
    positionMode = fromMaximized
    startX = e.clientX
    startW = panelWidth.value
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', stopResize)
  }

  // Normally a delta drag: dragging the handle LEFT widens the panel (inverted
  // relative to the old list-width model). From maximized it's position-based:
  // the left edge sits at the cursor, so width = viewport − cursorX, bounded
  // only by MIN_PANEL_WIDTH so it can start from (near) full width.
  function onMove(e) {
    if (!isResizing) return
    panelWidth.value = positionMode
      ? Math.max(MIN_PANEL_WIDTH, window.innerWidth - e.clientX)
      : clamp(startW + (startX - e.clientX))
  }

  function stopResize() {
    isResizing = false
    positionMode = false
    window.removeEventListener('mousemove', onMove)
    window.removeEventListener('mouseup', stopResize)
  }

  // Clears the transient rail state ONLY. It deliberately does not touch
  // panelMaximized/panelWidth: closing the last tab is not a signal that the
  // user wants full width back, and forcing it here also wrote that `true`
  // straight back through the persist watch above — so a half-width panel came
  // back maximized on the next record, no matter what had been chosen.
  function reset() {
    panelMinimized.value = false
  }

  // If the consuming component unmounts mid-drag (e.g. navigating away
  // before mouseup fires), stopResize() never runs and these window
  // listeners leak — every future mousemove anywhere in the app would keep
  // invoking onMove against a ref no component reads anymore.
  onUnmounted(() => {
    window.removeEventListener('mousemove', onMove)
    window.removeEventListener('mouseup', stopResize)
  })

  return { panelWidth, panelMinimized, panelMaximized, startResize, reset }
}
