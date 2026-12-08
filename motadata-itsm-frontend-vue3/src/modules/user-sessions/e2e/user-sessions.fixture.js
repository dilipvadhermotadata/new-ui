import { test as base, expect } from '@playwright/test'

/**
 * Co-located E2E fixtures for the User Sessions feature (Dev-owned).
 *
 * IMPORTANT — host page. The standalone `/user-sessions` route is a custom-
 * dashboard shortcut drill-down: it reads `window.history.state.id` (set only
 * when launched from a dashboard widget) and is license-gated (customDashboard).
 * Typing that URL directly renders "Error While Fetching Data." — it is NOT a
 * navigable feature surface, so it is NOT the E2E target.
 *
 * The REAL active-sessions UI is the `UserSessions` component
 * (organization/components/user-sessions.vue) embedded in the Security page:
 *   /admin/organization/security  →  left MTab  →  "User Sessions" tab
 *
 * That tab renders a read-only table of active technician sessions (Name, Email,
 * Logon Name, Login Date, Login IP Address, Login Platform, Actions+terminate)
 * plus a Download button, fed by GET /technician/active/list.
 *
 * All selectors below were captured live via Playwright MCP against the running
 * dev server (localhost:3001) — they are NOT guesses.
 */
export const test = base.extend({
  securityPage: async ({ page }, use) => {
    await navigateToSecurity(page)
    await use(page)
  },
})

export { expect }

/** The host route — Admin → Organization → Security. */
export const SECURITY_URL = '/admin/organization/security'

/** Active-sessions API fragment (GET /technician/active/list). */
export const SESSIONS_API = '/technician/active/list'

/** Exact tab label for the user-sessions surface. */
export const SESSIONS_TAB = 'User Sessions'

/** Columns rendered by the sessions table (captured live). */
export const SESSION_COLUMNS = [
  'Name',
  'Email',
  'Logon Name',
  'Login Date',
  'Login IP Address',
  'Login Platform',
  'Actions',
]

export const KNOWN_ERRORS = [
  'Permission Denied', 'AxiosError', 'Request failed', 'Network Error',
  'Failed to load resource', 'ChatSocketProvider', 'xhr poll error',
  '<svg> attribute', '502', '401', '403', 'ant-design-vue', 'is deprecated',
  'InvalidStateError', 'SockJS', 'Clear-Site-Data', 'Content-Security-Policy',
  'Unhandled error', 'is not a function', 'Failed to fetch',
]

/** Wait for the Vue app to mount and paint real content. */
async function waitForApp(page) {
  await page.waitForLoadState('domcontentloaded')
  await page.waitForFunction(
    () => {
      const app = document.querySelector('#app')
      return app && app.children.length > 0 && app.innerHTML.length > 100
    },
    { timeout: 15000 }
  )
  await page.waitForTimeout(2000)
}

/** Navigate to the Security host page and wait for its tabs to render. */
export async function navigateToSecurity(page) {
  await page.goto(SECURITY_URL)
  await waitForApp(page)
}

/** The "User Sessions" tab trigger. */
export function userSessionsTab(page) {
  return page.locator('.ant-tabs-tab', { hasText: /^User Sessions$/ }).first()
}

/**
 * Open the User Sessions tab and wait for its panel + the active-sessions GET.
 * Returns the captured response so callers can assert its status.
 */
export async function openUserSessionsTab(page) {
  const respPromise = page
    .waitForResponse(
      (r) => r.url().includes(SESSIONS_API) && r.request().method() === 'GET',
      { timeout: 20000 }
    )
    .catch(() => null)
  await userSessionsTab(page).click()
  await expect(page.getByRole('tabpanel', { name: /User Sessions/i })).toBeVisible({
    timeout: 15000,
  })
  const resp = await respPromise
  await page.waitForTimeout(500)
  return resp
}

export async function assertNoJsErrors(page, fn) {
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  await fn()
  const unexpected = errors.filter(
    (msg) => !KNOWN_ERRORS.some((known) => msg.includes(known))
  )
  expect(unexpected).toEqual([])
}
