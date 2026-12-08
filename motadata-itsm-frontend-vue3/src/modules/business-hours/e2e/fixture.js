import { test as base, expect } from '@playwright/test'

/**
 * Fixtures for the Business Hours admin module E2E tests.
 *
 * Admin module under /admin/business-hours
 *
 * Routes:
 *   /admin/business-hours          → list.vue
 *   /admin/business-hours/create   → create.vue
 *   /admin/business-hours/:id      → edit.vue
 *
 * UI shape:
 *   List:   "Business Hours" heading, "Add Business Hours" button
 *           table of business hour schedules
 *           API: GET /bizHour
 */
export const test = base.extend({
  businessHoursPage: async ({ page }, use) => {
    await page.goto(BUSINESS_HOURS_URL)
    await page.waitForLoadState('domcontentloaded')
    await use(page)
  },
})

export { expect }

export const BUSINESS_HOURS_URL = '/admin/business-hours'
export const BUSINESS_HOURS_CREATE_URL = '/admin/business-hours/create'

export const BUSINESS_HOURS_API = '/bizHour'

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
  await page.goto(BUSINESS_HOURS_URL, { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('main h4, main h3, main [class*="heading"], main [class*="page-header"]', { timeout: 30000 })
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
    (resp) => resp.url().includes(BUSINESS_HOURS_API) && resp.request().method() === 'GET',
    { timeout: 20000 }
  ).catch(() => null)
}
