import { test as base, expect } from '@playwright/test'

/**
 * Co-located E2E fixtures for the Service Catalog module (Dev-owned).
 *
 * Direct-routed CRUD module (own URLs, not under /admin):
 *   list   → /service-catalog                  (category tree + services grid)
 *   create → /service-catalog/create
 *   edit   → /service-catalog/<id>             (record surface; 12 MTab tabs)
 *   request-service → /service-catalog/request-service
 *   nested → /service-catalog/<id>/<sub>/create  (workflow/sla/approval/…)
 * `edit` is the record surface — there is no separate read-only detail.
 *
 * Selectors + content validated via chrome-devtools MCP against the live
 * server (E2E_BASE_URL) on 2026-06-03.
 */
export const test = base.extend({
  catalogPage: async ({ page }, use) => {
    await navigateTo(page)
    await use(page)
  },
})

export { expect }

/** Base path for service-catalog routes */
export const BASE_URL = '/service-catalog'

/** Page-load list search API fragment. */
export const SEARCH_API = '/service_catalog/search'

/** Nested sub-resource create routes (need a valid service id). */
export const SUB_RESOURCES = [
  'workflow',
  'sla',
  'approval',
  'scenario',
  'request-model',
  'print-template',
]

export const KNOWN_ERRORS = [
  'Permission Denied', 'AxiosError', 'Request failed', 'Network Error',
  'Failed to load resource', 'ChatSocketProvider', 'xhr poll error',
  '<svg> attribute', '502', '401', '403', 'ant-design-vue', 'is deprecated',
  'InvalidStateError', 'SockJS', 'Clear-Site-Data', 'Content-Security-Policy',
  'Unhandled error', 'is not a function', 'Failed to fetch',
]

/**
 * Navigate to a service-catalog route and wait for real content.
 * @param {import('@playwright/test').Page} page
 * @param {string} [subPath] - 'create', '<id>', `<id>/sla/create`, etc.
 */
export async function navigateTo(page, subPath) {
  const url = subPath ? `${BASE_URL}/${subPath}` : BASE_URL
  await page.goto(url)
  await page.waitForLoadState('domcontentloaded')
  await page.waitForFunction(
    () => {
      const app = document.querySelector('#app')
      return app && app.children.length > 0 && app.innerHTML.length > 100
    },
    { timeout: 15000 }
  )
  await page.waitForTimeout(1500)
}

/** The page header (h4 on list; page-header bar text on create/edit). */
export function pageHeader(page) {
  return page.locator('h4, [class*="page-header"]').first()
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
 * Discover a real service id from the first service card's link
 * (/service-catalog/<id>). The visible card is a guaranteed-navigable route.
 * @returns {Promise<string|null>}
 */
export async function discoverIdFromList(page) {
  await navigateTo(page)
  // Service cards link to /service-catalog/<digits>. They render after the
  // page-load search API resolves, so wait for the first card before reading.
  const candidates = page.locator('a[href*="/service-catalog/"]')
  await candidates.first().waitFor({ state: 'visible', timeout: 12000 }).catch(() => {})
  await page.waitForTimeout(500)
  const count = await candidates.count()
  for (let i = 0; i < count; i++) {
    const href = await candidates.nth(i).getAttribute('href')
    const m = (href || '').match(/\/service-catalog\/(\d+)(?:$|[/?#])/)
    if (m) return m[1]
  }
  return null
}
