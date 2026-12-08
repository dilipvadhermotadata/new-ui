import { ref, onUnmounted } from 'vue'

const MIN_SIDEBAR_WIDTH = 380
const MAX_SIDEBAR_WIDTH = 600
// Prototype measures 444px total for the sidebar column: a 390px properties
// panel beside the ~54px icon rail. This value covers both (the rail is a
// flex sibling inside the sidebar, not additional to this width).
const DEFAULT_SIDEBAR_WIDTH = 444

function clampWidth(width) {
  return Math.min(MAX_SIDEBAR_WIDTH, Math.max(MIN_SIDEBAR_WIDTH, width))
}

function loadFromStorage(storageKey) {
  try {
    const raw = localStorage.getItem(storageKey)
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

function saveToStorage(storageKey, data) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(data))
  } catch {
    // ignore quota errors
  }
}

/**
 * Resizable sidebar + active-panel state for a V2 detail page.
 * Each module passes its own `storageKey` so widths persist per module
 * rather than bleeding across ticket / asset detail pages.
 */
export function useDetailLayout({ storageKey, defaultPanel = 'properties' } = {}) {
  const stored = loadFromStorage(storageKey)

  const sidebarWidth = ref(stored.sidebarWidth ?? DEFAULT_SIDEBAR_WIDTH)
  // Not restored from storage: every record opens on the default panel rather
  // than whichever one was last picked on another record.
  const activePanel = ref(defaultPanel)
  const isFullView = ref(false)
  // Exposed so the sidebar can suspend its own width transition while this
  // is true — mousemove already drives width 1:1 with the cursor here, and
  // animating on top of that would make the drag visibly lag behind it. The
  // transition is for the OTHER width changes (the container-query collapse
  // to the icon-only rail on a narrow viewport), which aren't driven by a
  // mousemove sequence at all.
  const isResizing = ref(false)

  let startX = 0
  let startWidth = 0

  function setActivePanel(id) {
    activePanel.value = id
  }

  function onMouseMove(e) {
    if (!isResizing.value) return
    const delta = startX - e.clientX
    sidebarWidth.value = clampWidth(startWidth + delta)
  }

  function onMouseUp() {
    if (!isResizing.value) return
    isResizing.value = false
    document.body.style.cursor = ''
    document.body.style.userSelect = ''
    saveToStorage(storageKey, { sidebarWidth: sidebarWidth.value })
    document.removeEventListener('mousemove', onMouseMove)
    document.removeEventListener('mouseup', onMouseUp)
  }

  function startResize(e) {
    isResizing.value = true
    startX = e.clientX
    startWidth = sidebarWidth.value
    document.body.style.cursor = 'col-resize'
    document.body.style.userSelect = 'none'
    document.addEventListener('mousemove', onMouseMove)
    document.addEventListener('mouseup', onMouseUp)
  }

  function toggleFullView() {
    isFullView.value = !isFullView.value
  }

  onUnmounted(() => {
    document.removeEventListener('mousemove', onMouseMove)
    document.removeEventListener('mouseup', onMouseUp)
  })

  return {
    sidebarWidth,
    activePanel,
    isFullView,
    isResizing,
    setActivePanel,
    startResize,
    toggleFullView,
  }
}
