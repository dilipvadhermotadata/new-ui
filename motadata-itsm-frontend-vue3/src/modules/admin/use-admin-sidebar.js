import { computed, ref } from 'vue'

// Shared collapse state for the admin sidebar. Lives at module scope so the toggle
// button (rendered in the admin header) and the sidebar itself (which owns the
// hover-reveal behaviour) read and write the same state. The pinned preference is
// persisted to localStorage so the choice survives navigation and reloads.
const COLLAPSE_KEY = 'admin_sidebar_collapsed'

function readCollapsed() {
  try {
    return localStorage.getItem(COLLAPSE_KEY) === '1'
  } catch (e) {
    return false
  }
}

// The user's pinned preference (persisted). Drives the nav on ordinary admin pages.
const collapsed = ref(readCollapsed())

// Routes can ask the nav to default to its collapsed/hover-reveal state regardless of
// the pinned preference — full-page drill-downs (e.g. the form builder) set this so the
// page gets the full width. It's transient (not persisted) and the toggle can override
// it, so the user can still pin the nav open while on such a page.
const routeForceCollapsed = ref(false)

// What the sidebar actually renders with: collapsed when the route forces it OR the
// user pinned it closed.
const effectiveCollapsed = computed(() => routeForceCollapsed.value || collapsed.value)

function setCollapsed(value) {
  collapsed.value = value
  try {
    localStorage.setItem(COLLAPSE_KEY, value ? '1' : '0')
  } catch (e) {
    // ignore storage failures (private mode etc.)
  }
}

function setRouteForceCollapsed(value) {
  routeForceCollapsed.value = value
}

function toggleCollapsed() {
  // The toggle flips whatever state is currently visible. On a full-page route this
  // also releases the route-forced collapse, so clicking "expand" pins the nav open
  // even there; the new state becomes the user's pinned preference.
  const next = !effectiveCollapsed.value
  routeForceCollapsed.value = false
  setCollapsed(next)
}

export function useAdminSidebar() {
  return {
    collapsed,
    effectiveCollapsed,
    routeForceCollapsed,
    setCollapsed,
    setRouteForceCollapsed,
    toggleCollapsed,
  }
}
