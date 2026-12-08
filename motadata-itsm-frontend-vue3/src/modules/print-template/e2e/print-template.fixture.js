import { test as base, expect } from '@playwright/test'

/**
 * Shared fixtures for the Print Template module E2E tests.
 *
 * Shape: CRUD List. The module lives under the Admin shell, so every URL is
 * prefixed with `/admin`. The list view has a hard route guard
 * (`isValidRoute` in print-template-list.vue) that redirects to 404 unless the
 * `?type=<module>` query is present — so EVERY navigation must carry it.
 * There is no read-only detail page; the "detail" surface is the edit form.
 *
 * Route map (all under /admin, all require ?type=request):
 *   /admin/print-template?type=request                       → list (module tabs)
 *   /admin/print-template/create?type=request                → create form
 *   /admin/print-template/edit/:moduleName/:id?type=request  → edit form (detail)
 *
 * Page-load APIs (captured via MCP browser):
 *   List:        POST /api/request/print/template/search/byqual
 *   Detail/edit: GET  /api/print/template/:id
 *
 * Exact MCP-captured content used in toContainText / role assertions:
 *   List header:        "Print Templates"
 *   Search placeholder: "Select field to search..."
 *   Create button:      #create-template-btn → "Create Print Template"
 *   Create title:       "Create Print Template"
 *   Edit title:         "Edit Print Template"
 *   Submit (create):    #create-btn → "Create"
 *   Submit (edit):      #update-btn → "Update"
 *   Cancel:             #cancel-btn → "Cancel"
 *   Primary field:      #name-input, placeholder "Template Name", label "Template Name *"
 */
export const test = base.extend({
  printTemplatePage: async ({ page }, use) => {
    await page.goto(`${MODULE_URL}${LIST_QUERY}`)
    await page.waitForLoadState('domcontentloaded')
    await use(page)
  },
})

export { expect }

/** Base path for the list route (Admin-prefixed). */
export const MODULE_URL = '/admin/print-template'

/** Mandatory query — without it the list guard redirects to 404. */
export const LIST_QUERY = '?type=request'

/** Page-load / detail API fragments (matched against request URLs). */
export const LIST_API = 'print/template/search/byqual'
export const DETAIL_API = 'print/template/' // GET /api/print/template/:id

/** Exact MCP-captured content. */
export const PAGE_HEADER = 'Print Templates'
export const SEARCH_PLACEHOLDER = 'Select field to search...'
export const CREATE_BTN_LABEL = 'Create Print Template'
export const CREATE_TITLE = 'Create Print Template'
export const EDIT_TITLE = 'Edit Print Template'
export const NAME_PLACEHOLDER = 'Template Name'

/**
 * Known errors that are expected and can be safely ignored.
 * Copied from the shared ticket / ai-knowledge fixtures — same dev-server noise.
 */
export const KNOWN_ERRORS = [
  'Permission Denied', 'AxiosError', 'Request failed', 'Network Error',
  'Failed to load resource', 'ChatSocketProvider', 'xhr poll error',
  '<svg> attribute', '502', '401', '403', '404',
  'ant-design-vue', 'is deprecated',
  'InvalidStateError',
  'SockJS',
  'Clear-Site-Data',
  'Content-Security-Policy',
  'Unhandled error',
  'is not a function',
  'Failed to fetch',
  'WebSocket connection to',
  'handshake-token',
  'Could not find one or more icon', // dev-only FontAwesome icon-set warnings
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
 * Navigate to a full app URL and wait for #app to have real content.
 */
export async function navigateToUrl(page, url) {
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

/**
 * Navigate to a Print Template route and wait for #app content.
 * The `?type=request` query is appended automatically (required by the route
 * guard). Pass a sub-path WITHOUT the query, e.g. 'create' or 'edit/request/1'.
 *
 * @param {import('@playwright/test').Page} page
 * @param {string} [subPath] - '' for the list, 'create', or 'edit/request/:id'
 */
export async function navigateTo(page, subPath) {
  const base = subPath ? `${MODULE_URL}/${subPath}` : MODULE_URL
  await navigateToUrl(page, `${base}${LIST_QUERY}`)
}

/**
 * Wait for the print-template form (create/edit) to finish loading.
 * The form mounts a FlotoForm; the primary name input appears once loaded.
 */
export async function waitForFormLoad(page) {
  await page
    .locator('#name-input input')
    .first()
    .waitFor({ state: 'visible', timeout: 15000 })
    .catch(() => {})
  await page.waitForTimeout(1000)
}

/**
 * Discover the first record id from the list search API (POST byqual).
 * Returns a string id, or null when the seed environment is empty.
 *
 * @param {import('@playwright/test').Page} page
 * @returns {Promise<string|null>}
 */
export async function discoverIdFromApi(page) {
  const responsePromise = page.waitForResponse(
    (resp) =>
      resp.url().includes(LIST_API) && resp.request().method() === 'POST',
    { timeout: 20000 }
  ).catch(() => null)

  await navigateTo(page)
  const response = await responsePromise

  if (response && response.ok()) {
    try {
      const data = await response.json()
      const list = data.objectList || data.items || data.list || []
      if (list.length > 0 && list[0].id !== undefined) return String(list[0].id)
    } catch { /* JSON parse failed */ }
  }

  // DOM fallback — read the id out of the first edit link.
  const link = page.locator('a[href*="/print-template/edit/"]').first()
  if (await link.isVisible({ timeout: 3000 }).catch(() => false)) {
    const href = await link.getAttribute('href')
    const match = (href || '').match(/\/edit\/[^/]+\/(\d+)/)
    if (match) return match[1]
  }

  return null
}
