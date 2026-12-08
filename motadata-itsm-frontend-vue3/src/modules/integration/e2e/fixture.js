import { test as base, expect } from '@playwright/test'

/**
 * Fixtures for the Integration admin module E2E tests.
 *
 * Admin module under /admin/integration
 *
 * Routes:
 *   /admin/integration   → list.vue (tabs: REST Integration, App Integration)
 *
 * UI shape:
 *   List:   left tab panel — "REST Integration" tab, "App Integration" tab
 *           REST tab: list of API integrations with search
 *           App tab: app integration cards/list
 *           API: POST /integration/search/byqual (REST), POST /apicredential/search/byqual
 */
export const test = base.extend({
  integrationPage: async ({ page }, use) => {
    await page.goto(INTEGRATION_URL)
    await page.waitForLoadState('domcontentloaded')
    await use(page)
  },
})

export { expect }

export const INTEGRATION_URL = '/admin/integration'

export const INTEGRATION_API = '/integration/search/byqual'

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
  await page.goto(INTEGRATION_URL, { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('main [role="tab"], main [class*="tab"]', { timeout: 30000 })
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
    (resp) => resp.url().includes(INTEGRATION_API) && resp.request().method() === 'POST',
    { timeout: 20000 }
  ).catch(() => null)
}
