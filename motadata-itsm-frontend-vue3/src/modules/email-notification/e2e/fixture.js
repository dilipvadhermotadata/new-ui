import { test as base, expect } from '@playwright/test'

/**
 * Fixtures for the Email Notification admin module E2E tests.
 *
 * Admin module under /admin/email-notification
 *
 * Routes:
 *   /admin/email-notification                    → list.vue
 *   /admin/email-notification/:moduleName/:id    → edit.vue
 *
 * UI shape:
 *   List:   search input, AutomationFilterPicker, notification table
 *           module filter, enable toggle per notification
 *           No standalone create — notifications are pre-seeded per module
 *           API: POST /{moduleName}/emailnotification/search/byqual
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

export const EMAIL_NOTIFICATION_API = '/emailnotification/search/byqual'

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
  await page.goto(EMAIL_NOTIFICATION_URL, { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('main h4, main h3, main [class*="heading"], main [class*="page-header"], main table', { timeout: 30000 })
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

export async function waitForListApiResponse(page) {
  return page.waitForResponse(
    (resp) => resp.url().includes(EMAIL_NOTIFICATION_API) && resp.request().method() === 'POST',
    { timeout: 20000 }
  ).catch(() => null)
}
