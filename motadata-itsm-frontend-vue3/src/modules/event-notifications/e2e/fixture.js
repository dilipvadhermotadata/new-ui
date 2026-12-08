import { test as base, expect } from '@playwright/test'

/**
 * Fixtures for the Event Notifications admin module E2E tests.
 *
 * Admin module under /admin/event-notifications
 *
 * Routes:
 *   /admin/event-notifications                          → list.vue (tabs: App Notification, SMS)
 *   /admin/event-notifications/:moduleName/:id          → edit.vue (email template)
 *   /admin/event-notifications/sms/:moduleName/:id      → sms-notification-edit.vue
 *
 * UI shape:
 *   List:   left tab panel — "App Notification" tab, SMS tab
 *           each tab embeds EmailNotificationList component
 *           API: POST /{moduleName}/emailnotification/search/byqual (via embedded list)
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

export const EVENT_NOTIFICATIONS_API = '/emailnotification/search/byqual'

export const KNOWN_ERRORS = [
  'Permission Denied', 'AxiosError', 'Request failed', 'Network Error',
  'Failed to load resource', 'ChatSocketProvider', 'xhr poll error',
  '<svg> attribute', '502', '401', '403',
  'ant-design-vue', 'is deprecated',
  'InvalidStateError', 'SockJS', 'Clear-Site-Data', 'Content-Security-Policy',
  'Unhandled error', 'is not a function', 'WebSocket connection to',
  'Failed to fetch', 'text/event-stream', 'X-Frame-Options', 'Refused to display',
]

export async function navigateTo(page) {
  await page.goto(EVENT_NOTIFICATIONS_URL, { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('main [role="tab"], main table, main [class*="tab"]', { timeout: 30000 })
  await page.waitForTimeout(1000)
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
