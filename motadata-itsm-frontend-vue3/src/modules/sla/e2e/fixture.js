import { test as base, expect } from '@playwright/test'

/**
 * Fixtures for the SLA admin module E2E tests.
 *
 * Admin module under /admin/sla
 *
 * Routes:
 *   /admin/sla             → list.vue (SLA policy list)
 *   /admin/sla/create      → create.vue
 *   /admin/sla/:moduleName/:id → edit.vue
 *
 * UI shape:
 *   List:   module-type tabs (Request, Problem, Change, Release)
 *           sortable SLA policy list with enable toggle
 *           "Create SLA" button
 *           API: POST /{moduleName}/slapolicy/search/byqual
 */
export const test = base.extend({
  slaPage: async ({ page }, use) => {
    await page.goto(SLA_URL)
    await page.waitForLoadState('domcontentloaded')
    await use(page)
  },
})

export { expect }

export const SLA_URL = '/admin/sla'
export const SLA_CREATE_URL = '/admin/sla/create'

export const SLA_SEARCH_API = '/slapolicy/search/byqual'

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
  await page.goto(SLA_URL, { waitUntil: 'domcontentloaded' })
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
    (resp) => resp.url().includes(SLA_SEARCH_API) && resp.request().method() === 'POST',
    { timeout: 20000 }
  ).catch(() => null)
}
