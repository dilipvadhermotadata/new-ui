import { test as base, expect } from '@playwright/test'

/**
 * Co-located E2E fixtures for the Change Model (Transition Model) admin module.
 *
 * Type-parameterized CRUD module mounted under /admin:
 *   list   → /admin/change-model/<moduleName>
 *   create → /admin/change-model/<moduleName>/create
 *   edit   → /admin/change-model/<moduleName>/edit/<id>
 * moduleName ∈ { request, problem, change, release }. There is no read-only
 * detail page — `edit` is the record surface.
 *
 * Selectors + content validated via chrome-devtools MCP against the live
 * server (E2E_BASE_URL) on 2026-06-03.
 */
export const test = base.extend({
  modelPage: async ({ page }, use) => {
    await navigateTo(page)
    await use(page)
  },
})

export { expect }

/** Admin base for this module */
export const BASE_URL = '/admin/change-model'

/** Default model type this suite targets */
export const DEFAULT_TYPE = 'change'

/** Page-load search API path fragment (shared across types). */
export const SEARCH_API = '/transitionModel/search'

export const KNOWN_ERRORS = [
  'Permission Denied', 'AxiosError', 'Request failed', 'Network Error',
  'Failed to load resource', 'ChatSocketProvider', 'xhr poll error',
  '<svg> attribute', '502', '401', '403', 'ant-design-vue', 'is deprecated',
  'InvalidStateError', 'SockJS', 'Clear-Site-Data', 'Content-Security-Policy',
  'Unhandled error', 'is not a function', 'Failed to fetch',
]

/**
 * Navigate to a change-model route and wait for real content.
 * @param {import('@playwright/test').Page} page
 * @param {string} [subPath] - 'create', or `edit/<id>`. Omit for the list.
 * @param {string} [moduleName=DEFAULT_TYPE]
 */
export async function navigateTo(page, subPath, moduleName = DEFAULT_TYPE) {
  const url = subPath
    ? `${BASE_URL}/${moduleName}/${subPath}`
    : `${BASE_URL}/${moduleName}`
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
 * Discover a real transition-model record id by reading the first row's
 * edit link (/admin/change-model/<type>/edit/<id>). The visible row is a
 * guaranteed-navigable edit route.
 * @returns {Promise<string|null>}
 */
export async function discoverIdFromList(page, moduleName = DEFAULT_TYPE) {
  await navigateTo(page, undefined, moduleName)
  const link = page.locator(`a[href*="/admin/change-model/${moduleName}/edit/"]`).first()
  if (await link.isVisible({ timeout: 5000 }).catch(() => false)) {
    const href = await link.getAttribute('href')
    const match = (href || '').match(/\/edit\/(\d+)/)
    if (match) return match[1]
  }
  return null
}
