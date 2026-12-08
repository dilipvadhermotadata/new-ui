import { test as base, expect } from '@playwright/test'

/**
 * Co-located E2E fixtures for the Status module (Dev-owned).
 *
 * Admin module — routes spread into /admin (admin-routes.js: `...StatusRoutes`).
 * The single route REQUIRES a `?type=<module>` query param
 * (request|problem|change|asset|cmdb|release|task); a missing/invalid type
 * triggers router.replace({ name: '404' }). Only navigable URL:
 *   /admin/status?type=request   → views/list.vue (module tabs + status list)
 *
 * Per module, list.vue renders Statuses (request/problem/task),
 * ChangeStatuses (change/release) or AssetStatuses (asset/cmdb). Add happens in
 * an MPopover StatusForm ("Add Status" → popover, overlay `.form-overlay`);
 * edit is inline per StatusItem. There are no CRUD routes.
 *
 * List-load API: POST /<module>/status/search/byqual.
 *
 * MCP-UNVALIDATED selectors are source-derived and validated by the run.
 */
export const test = base.extend({
  statusPage: async ({ page }, use) => {
    await navigateTo(page)
    await use(page)
  },
})

export { expect }

/** Module type the suite scopes to (must be license-allowed for the user). */
export const MODULE_TYPE = 'request'

/** Base path + required type query. */
export const BASE_URL = `/admin/status?type=${MODULE_TYPE}`

/** List-load API fragment (POST /<module>/status/search/byqual). */
export const LIST_API = `/${MODULE_TYPE}/status/search/byqual`

export const KNOWN_ERRORS = [
  'Permission Denied', 'AxiosError', 'Request failed', 'Network Error',
  'Failed to load resource', 'ChatSocketProvider', 'xhr poll error',
  '<svg> attribute', '502', '401', '403', 'ant-design-vue', 'is deprecated',
  'InvalidStateError', 'SockJS', 'Clear-Site-Data', 'Content-Security-Policy',
  'Unhandled error', 'is not a function', 'Failed to fetch',
]

/**
 * Navigate to the status list (type-scoped) and wait for real content.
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

/** The "Add Status" trigger (an <a role="button"> in the StatusForm popover). */
export function addStatusTrigger(page) {
  return page.getByRole('button', { name: /add status/i }).first()
}

/**
 * Open the inline add-status popover and wait for its form to render.
 * The form renders in an ant popover overlay (`.form-overlay`); returns once
 * #name-input's <input> is visible (the strong "popover open" signal).
 */
export async function openAddPopover(page) {
  await navigateTo(page)
  await addStatusTrigger(page).waitFor({ state: 'visible', timeout: 15000 })
  await addStatusTrigger(page).click()
  await page.locator('.form-overlay #name-input input, #name-input input').first()
    .waitFor({ state: 'visible', timeout: 10000 })
  await page.waitForTimeout(500)
}
