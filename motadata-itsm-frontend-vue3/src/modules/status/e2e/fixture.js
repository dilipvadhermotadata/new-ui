import { test as base, expect } from '@playwright/test'

/**
 * Fixtures for the Status admin module E2E tests.
 *
 * Admin module under /admin/status (query param ?type= selects module)
 *
 * Routes:
 *   /admin/status          → list.vue (status list with inline management)
 *
 * UI shape:
 *   List:   module-type tabs (Request, Problem, Change, Release, Asset)
 *           status list with colour, order management
 *           API: GET /{moduleName}/status
 */
export const test = base.extend({
  statusPage: async ({ page }, use) => {
    await page.goto(STATUS_URL)
    await page.waitForLoadState('domcontentloaded')
    await use(page)
  },
})

export { expect }

export const STATUS_URL = '/admin/status'

export const STATUS_API = '/status'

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
  await page.goto(STATUS_URL, { waitUntil: 'domcontentloaded' })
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
