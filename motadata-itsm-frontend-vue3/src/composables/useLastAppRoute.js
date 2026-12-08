import { ref } from 'vue'
import Constants from '@constants'
import { getItem, setItem, removeItem } from '@utils/localstore'

// Modules that render inside the admin shell (admin sidebar).
export const ADMIN_SHELL_MODULES = [Constants.ADMIN, 'service-catalog']

// Modules linked from both sides of the app — the CSV import-batch pages hang off ~20
// list pages in admin modules AND technician-portal modules. Which shell they belong to
// therefore can't be read off the route; it's inherited from wherever they were opened.
const SHELL_INHERITING_MODULES = ['import-csv-batch']

const LAST_APP_ROUTE_KEY = 'lastAppRoute'
const SHELL_ORIGIN_KEY = 'shellOriginIsAdmin'

// Whether the current shell-inheriting page was opened from the admin shell. Persisted so
// a refresh on the batch page keeps the shell it was opened with.
const openedFromAdmin = ref(getItem(SHELL_ORIGIN_KEY) === true)

// The last authenticated app (non-admin) route the user visited. The admin sidebar's
// "Back to App" link reads this so returning lands where the user left off instead of
// always resetting to the dashboard. Backed by localStorage so it survives a hard refresh.
const lastAppRoute = ref(getItem(LAST_APP_ROUTE_KEY) || null)

function matchesModule(route, modules) {
  return (route.matched || []).some((r) => modules.includes(r.meta?.moduleName))
}

// True when the route renders inside the admin shell (used by the layout to decide
// whether to show the admin sidebar, and here to exclude admin pages from "Back to App").
export function isAdminRoute(route) {
  if (route.meta?.requesterPortal) return false
  if (matchesModule(route, SHELL_INHERITING_MODULES)) return openedFromAdmin.value
  return matchesModule(route, ADMIN_SHELL_MODULES)
}

// "Back to App" is a shell transition, not a normal navigation: the destination must
// render in the app shell even though we're coming from an admin route. Set by the
// admin sidebar's link and consumed by the next recordShellOrigin().
let leavingAdminShell = false

export function exitAdminShell() {
  leavingAdminShell = true
}

// Latch which shell a shell-inheriting page was entered from. Must run before the layout
// reads isAdminRoute() for the new route, so the router calls it from beforeResolve.
export function recordShellOrigin(to, from) {
  const leavingAdmin = leavingAdminShell
  leavingAdminShell = false
  if (!matchesModule(to, SHELL_INHERITING_MODULES)) return
  // Cold load / hard refresh has no previous route — keep the persisted origin.
  if (!from.matched?.length) return
  // Navigating within the batch pages (e.g. switching module) keeps the original origin.
  if (matchesModule(from, SHELL_INHERITING_MODULES)) return
  openedFromAdmin.value = leavingAdmin ? false : isAdminRoute(from)
  setItem(SHELL_ORIGIN_KEY, String(openedFromAdmin.value))
}

// Remember real app pages only — skip the admin shell (the thing we navigate back FROM)
// and pages seen while signed out, like login, so "Back to App" never returns to those.
// `meta.public` alone can't decide this: /dashboard is flagged public purely so the ?mid
// chart embed bypasses the auth guard, yet it's a real app page.
// Standalone LoginLayout pages (survey response, ticket feedback, print, 404) are skipped
// even when signed in: returning to an already-submitted survey traps the user in a loop.
export function recordAppRoute(route, loggedIn = false) {
  if (route.meta?.public && !loggedIn) return
  if (route.meta?.layout === 'LoginLayout') return
  if (isAdminRoute(route)) return
  lastAppRoute.value = route.fullPath
  setItem(LAST_APP_ROUTE_KEY, route.fullPath)
}

// Cleared on logout so the next user in this browser doesn't inherit the previous
// session's landing page.
export function clearAppRoute() {
  lastAppRoute.value = null
  removeItem(LAST_APP_ROUTE_KEY)
}

export function useLastAppRoute() {
  return { lastAppRoute }
}
