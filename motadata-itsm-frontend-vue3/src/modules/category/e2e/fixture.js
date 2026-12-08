import { test as base, expect } from '@playwright/test'

/**
 * Fixtures for the Category admin module E2E tests.
 *
 * Admin module under /admin/category (query param ?type= selects module)
 *
 * Routes:
 *   /admin/category          → category-list.vue (list)
 *
 * UI shape:
 *   List:   module-type tabs (Request, Problem, Change, Release, Asset)
 *           tree-based category list with add/edit inline
 *           API: POST /{moduleName}/category/search/byqual
 */
export const test = base.extend({
  categoryPage: async ({ page }, use) => {
    await page.goto(CATEGORY_URL)
    await page.waitForLoadState('domcontentloaded')
    await use(page)
  },
})

export { expect }

export const CATEGORY_URL = '/admin/category'

export const CATEGORY_SEARCH_API = '/category/search/byqual'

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
  await page.goto(CATEGORY_URL, { waitUntil: 'domcontentloaded' })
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
    (resp) => resp.url().includes(CATEGORY_SEARCH_API) && resp.request().method() === 'POST',
    { timeout: 20000 }
  ).catch(() => null)
}
