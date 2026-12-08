import { test as base, expect } from '@playwright/test'

/**
 * Co-located E2E fixtures for the Business Service module (Dev-owned).
 *
 * Admin SINGLE-ROUTE CRUD module — routes are spread into the /admin tree
 * (admin-routes.js: `...BusinessServiceRoutes`), so the only URL is:
 *   list → /admin/business-service     (FlotoCrudContainer as-table)
 *
 * There are NO separate create/edit/detail routes. Create and edit happen
 * INLINE: FlotoCrudContainer's form-* slots render inside a FlotoDrawerForm
 * (an ant MDrawer, `:open="editingItem !== null"`). The "Create Business
 * Service" button and the row pencil/name both open that same drawer.
 *
 * List API: POST /businessservice/search/byqual (page-load + search).
 *
 * MCP-UNVALIDATED selectors are derived from source `id`s and validated by the
 * test run against the live server. Text assertions use composed-i18n tokens.
 */
export const test = base.extend({
  servicePage: async ({ page }, use) => {
    await navigateTo(page)
    await use(page)
  },
})

export { expect }

/** Base path for Business Service routes (admin-mounted, single route). */
export const BASE_URL = '/admin/business-service'

/** Page-load + search list API fragment (POST /businessservice/search/byqual). */
export const SEARCH_API = '/businessservice/search/byqual'

export const KNOWN_ERRORS = [
  'Permission Denied', 'AxiosError', 'Request failed', 'Network Error',
  'Failed to load resource', 'ChatSocketProvider', 'xhr poll error',
  '<svg> attribute', '502', '401', '403', 'ant-design-vue', 'is deprecated',
  'InvalidStateError', 'SockJS', 'Clear-Site-Data', 'Content-Security-Policy',
  'Unhandled error', 'is not a function', 'Failed to fetch',
]

/**
 * Navigate to the Business Service list and wait for real content.
 * @param {import('@playwright/test').Page} page
 */
export async function navigateTo(page) {
  await page.goto(BASE_URL)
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

/** The "Create Business Service" toolbar button (MButton, no id, by label). */
export function createButton(page) {
  return page.getByRole('button', { name: /create business service/i }).first()
}

/**
 * Open the inline create drawer and wait for its form to render.
 * Returns once #name-input's <input> is visible (the strong "drawer open" signal).
 */
export async function openCreateDrawer(page) {
  await navigateTo(page)
  await page.waitForTimeout(1000)
  await createButton(page).click()
  await page.locator('#name-input input').first()
    .waitFor({ state: 'visible', timeout: 10000 })
  await page.waitForTimeout(500)
}
