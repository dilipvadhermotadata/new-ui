import { test as base, expect } from '@playwright/test'

/**
 * Co-located E2E fixtures for the Business Hours module (Dev-owned).
 *
 * Admin CRUD module — routes are spread into the /admin tree
 * (admin-routes.js: `...BusinessHoursRoutes`), so the URL base is
 * `/admin/business-hours`:
 *   list   → /admin/business-hours          (FlotoCrudContainer as-table)
 *   create → /admin/business-hours/create    (BusinessHourForm)
 *   edit   → /admin/business-hours/<id>       (BusinessHourForm — edit/detail)
 *
 * `edit` IS the record surface — there is no separate read-only detail route,
 * and the edit route takes a SINGLE param (`:id`).
 *
 * List API: GET /bizHour (page-load — not a POST search).
 * Record API: GET /bizHour/<id>.
 *
 * MCP-UNVALIDATED: the dev server was DOWN during scaffold (curl → 000) and
 * translation JSON is loaded from the backend (not in the repo). Selectors are
 * derived from source `id`s; text assertions use composed-i18n expectations and
 * tolerant regexes. Re-validate against a live server when one is available.
 */
export const test = base.extend({
  bizHourPage: async ({ page }, use) => {
    await navigateTo(page)
    await use(page)
  },
})

export { expect }

/** Base path for Business Hours routes (admin-mounted). */
export const BASE_URL = '/admin/business-hours'

/** Page-load list API fragment (GET /bizHour). */
export const LIST_API = '/bizHour'

export const KNOWN_ERRORS = [
  'Permission Denied', 'AxiosError', 'Request failed', 'Network Error',
  'Failed to load resource', 'ChatSocketProvider', 'xhr poll error',
  '<svg> attribute', '502', '401', '403', 'ant-design-vue', 'is deprecated',
  'InvalidStateError', 'SockJS', 'Clear-Site-Data', 'Content-Security-Policy',
  'Unhandled error', 'is not a function', 'Failed to fetch',
]

/**
 * Navigate to a Business Hours route and wait for real content.
 * @param {import('@playwright/test').Page} page
 * @param {string} [subPath] - 'create', '<id>', etc.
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
  await page.waitForTimeout(2000)
}

/** The page header — FlotoPageHeader bar on create/edit. */
export function pageHeader(page) {
  return page.locator('.floto-page-header, [class*="page-header"]').first()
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
 * Wait for the BusinessHourForm (create/edit) to finish its skeleton load.
 * #name-input is the first required field; #add-update-btn always renders once
 * FlotoContentLoader resolves.
 */
export async function waitForFormLoad(page) {
  await page.locator('#name-input, #add-update-btn').first()
    .waitFor({ state: 'visible', timeout: 15000 })
  await page.waitForFunction(
    () => document.querySelectorAll('.ant-skeleton').length === 0,
    { timeout: 15000 }
  ).catch(() => {})
  await page.waitForTimeout(1000)
}

/**
 * Discover a real record id from the list DOM. Row name cells link to
 * /admin/business-hours/<id>. Returns the id string, or null when the list
 * is empty.
 * @returns {Promise<string|null>}
 */
export async function discoverIdFromList(page) {
  await navigateTo(page)
  const candidates = page.locator(`a[href*="${BASE_URL}/"]`)
  await candidates.first().waitFor({ state: 'visible', timeout: 12000 }).catch(() => {})
  await page.waitForTimeout(500)
  const count = await candidates.count()
  for (let i = 0; i < count; i++) {
    const href = await candidates.nth(i).getAttribute('href')
    // Match /admin/business-hours/<digits> but NOT /create.
    const m = (href || '').match(/\/admin\/business-hours\/(\d+)(?:$|[/?#])/)
    if (m) return m[1]
  }
  return null
}
