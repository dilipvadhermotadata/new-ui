import { test as base, expect } from '@playwright/test'

/**
 * Co-located E2E fixtures for the Category module (Dev-owned).
 *
 * Admin Tree/Explorer module — routes spread into /admin
 * (admin-routes.js: `...CategoryRoutes`). The single route REQUIRES a
 * `?type=<module>` query param (request|problem|change|release|asset); a
 * missing/invalid type triggers router.replace({ name: '404' }) and the
 * route's beforeEnter guard. So the only navigable URL is:
 *   /admin/category?type=request   → views/category-list.vue (InfiniteTree)
 *
 * Create / edit / add-sub-category all happen in an inline FlotoDrawerForm
 * (CategoryDrawer); reorder uses SortDrawer. There are no CRUD routes.
 *
 * Tree-load API: GET /<module>/category   (e.g. /request/category).
 *
 * MCP-UNVALIDATED selectors are source-derived and validated by the run.
 */
export const test = base.extend({
  categoryPage: async ({ page }, use) => {
    await navigateTo(page)
    await use(page)
  },
})

export { expect }

/** The module type the suite scopes to (must be license-allowed for the user). */
export const MODULE_TYPE = 'request'

/** Base path + required type query. */
export const BASE_URL = `/admin/category?type=${MODULE_TYPE}`

/** Tree-load API fragment (GET /<module>/category). */
export const TREE_API = `/${MODULE_TYPE}/category`

export const KNOWN_ERRORS = [
  'Permission Denied', 'AxiosError', 'Request failed', 'Network Error',
  'Failed to load resource', 'ChatSocketProvider', 'xhr poll error',
  '<svg> attribute', '502', '401', '403', 'ant-design-vue', 'is deprecated',
  'InvalidStateError', 'SockJS', 'Clear-Site-Data', 'Content-Security-Policy',
  'Unhandled error', 'is not a function', 'Failed to fetch',
]

/**
 * Navigate to the category tree (type-scoped) and wait for real content.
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

/** The "Add Category" link (FlotoAnchorLink → renders an <a>). */
export function addCategoryButton(page) {
  return page.locator('#add-category-btn').first()
}

/**
 * Open the inline add-category drawer and wait for its form to render.
 * Returns once #name-input's <input> is visible (the strong "drawer open" signal).
 */
export async function openAddDrawer(page) {
  await navigateTo(page)
  await addCategoryButton(page).waitFor({ state: 'visible', timeout: 15000 })
  await addCategoryButton(page).click()
  await page.locator('#name-input input').first()
    .waitFor({ state: 'visible', timeout: 10000 })
  await page.waitForTimeout(500)
}
