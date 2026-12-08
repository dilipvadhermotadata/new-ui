import { test as base, expect } from '@playwright/test'

/**
 * Fixtures for the Email Notification admin module E2E tests.
 *
 * Admin module under /admin/email-notification/ (directRoutesAvailable: false)
 * Manages event-driven Email/Teams/WhatsApp/Google Chat notifications.
 *
 * MCP-confirmed (live browser_snapshot, Technician Portal login):
 *   List:  /admin/email-notification
 *          search   input[placeholder="Search"]  (#search-box)
 *          filter   button "All"  (AutomationFilterPicker)
 *          tabs     role=tab — Request (selected), Problem, Change, Release,
 *                   Asset, Asset Update, CMDB, Knowledge, User, Task, ...
 *          columns  Name, Enabled, Actions
 *          rows     30 seeded notifications for Request (25/page, paginated)
 *          per-row  enable switch + edit pencil link
 *          NO page-header title, NO create button (notifications are seeded)
 *          API      POST /{module}/emailNotification/search/byqual
 *   Edit:  /admin/email-notification/:moduleName/:id   (e.g. /request/53)
 *          title    notification name ("Notify Requester when new Request is created")
 *          buttons  "Update" (submit), "Cancel", "Back" link
 *          fields   "Activate" switch, "Notify CC User" switch,
 *                   textbox "Subject" (required *), "Insert Placeholder",
 *                   Email/Teams/WhatsApp/Google Chat content sections
 *          API      GET /{module}/emailNotification/{id}
 *
 * Edit "Back" link and list row links navigate to the sibling event-notifications
 * module — but the email-notification module's OWN edit route renders the same
 * shared edit.vue and is directly testable.
 */
export const test = base.extend({
  emailNotificationPage: async ({ page }, use) => {
    await page.goto(EMAIL_NOTIFICATION_URL)
    await page.waitForLoadState('domcontentloaded')
    await use(page)
  },
})

export { expect }

export const EMAIL_NOTIFICATION_URL = '/admin/email-notification'

// API patterns — module segment varies by active tab (request, problem, change, ...)
export const SEARCH_API = '/emailNotification/search/byqual'
export const DETAIL_API = '/emailNotification/' // GET /{module}/emailNotification/{id}

export const KNOWN_ERRORS = [
  'Permission Denied', 'AxiosError', 'Request failed', 'Network Error',
  'Failed to load resource', 'ChatSocketProvider', 'xhr poll error',
  '<svg> attribute', '502', '401', '403',
  'ant-design-vue', 'is deprecated',
  'InvalidStateError', 'SockJS', 'Clear-Site-Data', 'Content-Security-Policy',
  'Unhandled error', 'is not a function', 'WebSocket connection to',
  'Failed to fetch', 'text/event-stream', 'X-Frame-Options', 'Refused to display',
]

/**
 * Navigate to the module list or an edit sub-path, then wait for the SPA to
 * paint real content. Uses #app content (not networkidle — WebSocket SPA).
 *   navigateTo(page)                  → list
 *   navigateTo(page, 'request/53')    → edit
 */
export async function navigateTo(page, subPath) {
  const url = subPath ? `${EMAIL_NOTIFICATION_URL}/${subPath}` : EMAIL_NOTIFICATION_URL
  await page.goto(url, { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(
    () => {
      const app = document.querySelector('#app')
      return app && app.children.length > 0 && app.innerHTML.length > 200
    },
    { timeout: 30000 }
  )
  await page.waitForTimeout(1500)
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

/**
 * Discover a real notification { moduleName, id } from the Request-tab list API.
 * Notifications are seeded (30 for Request), so a record always exists. Returns
 * null only if the API fails — downstream tests skip in that case.
 */
export async function discoverNotificationRef(page) {
  const respPromise = page.waitForResponse(
    (resp) => resp.url().includes(SEARCH_API) && resp.request().method() === 'POST',
    { timeout: 20000 }
  ).catch(() => null)

  await navigateTo(page)
  const response = await respPromise

  if (response && response.ok()) {
    try {
      const data = await response.json()
      const list = data.objectList || data.items || data.list || []
      if (list.length > 0) {
        return { moduleName: list[0].moduleName || 'request', id: String(list[0].id) }
      }
    } catch { /* JSON parse failed */ }
  }

  // DOM fallback — read the first edit link's id from its href
  const link = page.locator('a[href*="/event-notifications/"], a[href*="/email-notification/"]').first()
  if (await link.isVisible({ timeout: 3000 }).catch(() => false)) {
    const href = await link.getAttribute('href')
    const match = (href || '').match(/\/([a-z_]+)\/(\d+)(?:\?|$)/i)
    if (match) return { moduleName: match[1], id: match[2] }
  }

  return null
}
