import { test as base, expect } from '@playwright/test'

/**
 * Fixtures for the Event Notifications admin module E2E tests.
 *
 * Admin module under /admin/event-notifications/ (directRoutesAvailable: false).
 * A left-tabbed hub (MTab) of 3 panes + 2 edit routes:
 *   - App Notification         → embeds email-notification/views/list.vue
 *   - SMS Notification         → components/sms-notification-list.vue
 *   - SMS Gateway Configuration→ components/sms-gatway-config-tab.vue
 *
 * main.vue gates on the `admin.automation` permission (else replaces to 404).
 *
 * MCP-confirmed (live browser_snapshot, Technician Portal login):
 *   List:  /admin/event-notifications
 *          header   heading "Event Notifications" (h4)
 *          tabs     role=tab — "App Notification" (selected), "SMS Notification",
 *                   "SMS Gateway Configuration"
 *          App pane embeds email list: search input[placeholder="Search"],
 *                   filter "All", module tabs (Request...), 30 seeded rows,
 *                   row link → /admin/event-notifications/{module}/{id}
 *          App API  POST /{module}/emailNotification/search/byqual
 *          SMS pane: search + module tabs, EMPTY list (no SMS records seeded)
 *          SMS API  POST /{module}/smsNotification/search/byqual
 *          Gateway pane: "Enable SMS" switch, "API URL" (required *),
 *                   "Request Type" GET/POST radio, "Secure API" checkbox,
 *                   "Add Http Parameters/Headers", "Update" button
 *          Gateway API  GET /api/smsconfig
 *   Edit:  /admin/event-notifications/:moduleName/:id  (shared email edit.vue)
 *          title notification name, "Update"/"Cancel"/"Back", "Activate" switch,
 *          textbox "Subject" (required *), detail API GET /{module}/emailNotification/{id}
 *   SMS-Edit: /admin/event-notifications/sms/:moduleName/:id
 *          (no SMS records seeded → only invalid-id resilience is testable)
 */
export const test = base.extend({
  eventNotificationsPage: async ({ page }, use) => {
    await page.goto(EVENT_NOTIFICATIONS_URL)
    await page.waitForLoadState('domcontentloaded')
    await use(page)
  },
})

export { expect }

export const EVENT_NOTIFICATIONS_URL = '/admin/event-notifications'

// API patterns — module segment varies by active module tab
export const EMAIL_SEARCH_API = '/emailNotification/search/byqual'
export const SMS_SEARCH_API = '/smsNotification/search/byqual'
export const EMAIL_DETAIL_API = '/emailNotification/' // GET /{module}/emailNotification/{id}
export const SMS_CONFIG_API = '/api/smsconfig'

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
 * Navigate to the module list or an edit sub-path, then wait for real content.
 *   navigateTo(page)                    → list (3-tab hub)
 *   navigateTo(page, 'request/53')      → app-notification edit
 *   navigateTo(page, 'sms/request/1')   → sms-notification edit
 */
export async function navigateTo(page, subPath) {
  const url = subPath ? `${EVENT_NOTIFICATIONS_URL}/${subPath}` : EVENT_NOTIFICATIONS_URL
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
 * Discover a real app-notification { moduleName, id } from the App Notification
 * (email) list API. App notifications are seeded (30 for Request), so a record
 * always exists. Returns null only on API failure — callers skip in that case.
 */
export async function discoverNotificationRef(page) {
  const respPromise = page.waitForResponse(
    (resp) => resp.url().includes(EMAIL_SEARCH_API) && resp.request().method() === 'POST',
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

  // DOM fallback — read the first edit link's {module}/{id} from its href
  const link = page.locator('a[href*="/event-notifications/"]').first()
  if (await link.isVisible({ timeout: 3000 }).catch(() => false)) {
    const href = await link.getAttribute('href')
    const match = (href || '').match(/\/event-notifications\/([a-z_]+)\/(\d+)(?:\?|$)/i)
    if (match) return { moduleName: match[1], id: match[2] }
  }

  return null
}
