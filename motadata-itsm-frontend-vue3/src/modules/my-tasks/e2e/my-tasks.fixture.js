import { test as base, expect } from '@playwright/test'

/**
 * Shared fixtures for the My-Tasks module E2E tests.
 *
 * Routes: /my-tasks (list), /my-tasks/create, /my-tasks/edit/:id, /my-tasks/:id
 * Page-load API: POST /api/v1/mytasks
 * Detail API:    GET  /api/v1/task/:id
 */
export const test = base.extend({
  myTasksPage: async ({ page }, use) => {
    await page.goto('/my-tasks')
    await page.waitForLoadState('domcontentloaded')
    await use(page)
  },
})

export { expect }

/** Base URL for My-Tasks routes */
export const MY_TASKS_URL = '/my-tasks'

/**
 * Known errors that are expected and can be safely ignored.
 * Copied from ticket.fixture.js — same dev-server / vendor noise applies.
 */
export const KNOWN_ERRORS = [
  'Permission Denied', 'AxiosError', 'Request failed', 'Network Error',
  'Failed to load resource', 'ChatSocketProvider', 'xhr poll error',
  '<svg> attribute', '502', '401', '403',
  'ant-design-vue', 'is deprecated',
  'InvalidStateError',
  'SockJS',
  'Clear-Site-Data',
  'Content-Security-Policy',
  'Unhandled error',
  'is not a function',
  'WebSocket connection to',
]

/**
 * Assert that a page action produces no unexpected JavaScript errors.
 */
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
 * Navigate to a my-tasks route and wait for #app content.
 * @param {import('@playwright/test').Page} page
 * @param {string} [subPath] - Optional sub-path (e.g., 'create', '123', 'edit/123')
 */
export async function navigateTo(page, subPath) {
  const url = subPath ? `${MY_TASKS_URL}/${subPath}` : MY_TASKS_URL
  await page.goto(url, { timeout: 45000 })
  await page.waitForLoadState('domcontentloaded')
  await page.waitForFunction(
    () => {
      const app = document.querySelector('#app')
      return app && app.children.length > 0 && app.innerHTML.length > 100
    },
    { timeout: 20000 }
  )
  await page.waitForTimeout(2000)
}

/**
 * Navigate to the list page and wait for the list-page header to mount.
 * The list page is gated by main.vue's async checkAccess() — bundle load,
 * permission check, then RouterView renders list.vue. Under parallel test
 * load this can take 10-15s.
 */
export async function navigateToList(page) {
  await navigateTo(page)
  // Wait for the my-tasks page header OR the table to appear.
  const pageHeader = page.locator('[class*="page-header"]').first()
  const table = page.locator('table.item-list-table').first()
  const noData = page.locator('.floto-no-data').first()
  await Promise.race([
    pageHeader.waitFor({ state: 'visible', timeout: 20000 }),
    table.waitFor({ state: 'visible', timeout: 20000 }),
    noData.waitFor({ state: 'visible', timeout: 20000 }),
  ]).catch(() => {})
  await page.waitForTimeout(500)
}

/**
 * Wait for the list page-load API to fire and resolve.
 * The list view triggers POST /mytasks on mount via FlotoCrudContainer.
 */
export function waitForListSearchResponse(page) {
  return page
    .waitForResponse(
      (resp) =>
        resp.url().includes('/mytasks') &&
        resp.request().method() === 'POST',
      { timeout: 20000 }
    )
    .catch(() => null)
}

/**
 * Wait for the detail page GET API to fire and resolve.
 */
export function waitForDetailGetResponse(page) {
  return page
    .waitForResponse(
      (resp) =>
        /\/task\/\d+(\?|$)/.test(resp.url()) &&
        resp.request().method() === 'GET',
      { timeout: 20000 }
    )
    .catch(() => null)
}

/**
 * Wait for the task create form to load. Mirrors ticket-form skeleton wait:
 * the form is dynamic (fields come from /module/task/form), so we wait for
 * either the create-btn submit button or the cancel link to be visible.
 */
export async function waitForFormLoad(page) {
  const createBtn = page.locator('#create-btn')
  const cancelBtn = page.locator('#cancel-btn')
  await Promise.race([
    createBtn.waitFor({ state: 'visible', timeout: 15000 }),
    cancelBtn.waitFor({ state: 'visible', timeout: 15000 }),
  ]).catch(() => {})
  await page.waitForTimeout(1500)
}

/**
 * Wait for the detail page status/back button to render.
 * Returns true if loaded successfully, false if the page hit an error state.
 */
export async function waitForDetailLoad(page) {
  const statusBtn = page
    .getByRole('button', {
      name: /^(Open|In Progress|Pending|Resolved|Closed|New|Assigned|Submitted|Approved|Rejected|Cancelled|Implementation|Review|Planning|InProgress)$/i,
    })
    .first()
  const errorHeading = page.getByRole('heading', { name: /Error|Not Found/i }).first()
  await Promise.race([
    statusBtn.waitFor({ state: 'visible', timeout: 15000 }),
    errorHeading.waitFor({ state: 'visible', timeout: 15000 }),
  ]).catch(() => {})
  await page.waitForTimeout(1000)
  const hasError = await errorHeading.isVisible().catch(() => false)
  return !hasError
}

/**
 * Discover a real task ID from the list page-load API response.
 * Falls back to scanning the DOM for an edit/view link if the API has no rows.
 * @returns {Promise<string|null>}
 */
export async function discoverTaskIdFromApi(page) {
  const responsePromise = waitForListSearchResponse(page)
  await navigateToList(page)
  const response = await responsePromise
  if (response && response.ok()) {
    try {
      const data = await response.json()
      const list = data.objectList || data.list || []
      if (list.length > 0) return String(list[0].id)
    } catch {
      // JSON parse failed — fall through
    }
  }

  // Fallback: find an edit link in the DOM (list rows expose /my-tasks/edit/:id)
  const editLink = page.locator('a[href*="/my-tasks/edit/"]').first()
  if (await editLink.isVisible({ timeout: 3000 }).catch(() => false)) {
    const href = await editLink.getAttribute('href')
    const match = (href || '').match(/\/my-tasks\/edit\/(\d+)/)
    if (match) return match[1]
  }
  return null
}
