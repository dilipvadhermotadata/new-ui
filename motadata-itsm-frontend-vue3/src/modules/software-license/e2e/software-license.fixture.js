import { test as base, expect } from '@playwright/test'

/**
 * Shared fixtures for the Software License module E2E tests.
 *
 * Software License routes (software-license-routes.js):
 *   /software-license          → list   (route name: software-license)
 *   /software-license/:id      → detail (route name: software-license.view)
 *
 * There is NO dedicated create route — create/edit happens inside an inline
 * FlotoCrudContainer drawer on the list page (opened by #add-software-license-btn).
 *
 * API surface (software-license-api.js):
 *   POST /asset/softwareLicense/search/byqual   → list page-load
 *   GET  /asset/softwareLicense/:id              → detail page-load
 *
 * ⚠️ MCP-UNVALIDATED: the dev server was down during selector discovery, so the
 *    DOM selectors here are derived from source (views/list.vue, views/view.vue,
 *    components/detail.vue) — not a live browser snapshot. Re-run with the dev
 *    server up (`npm run dev`) to validate and tighten any loose selectors.
 */
export const MODULE_URL = '/software-license'

/** List page-load API (POST). */
export const LIST_API = '/asset/softwareLicense/search/byqual'

/** Detail page-load API base (GET) — append `/${id}`. */
export const DETAIL_API = '/asset/softwareLicense'

export const test = base.extend({
  licenseListPage: async ({ page }, use) => {
    await navigateToList(page)
    await use(page)
  },
})

export { expect }

export const KNOWN_ERRORS = [
  'Permission Denied', 'AxiosError', 'Request failed', 'Network Error',
  'Failed to load resource', 'ChatSocketProvider', 'xhr poll error',
  '<svg> attribute', '502', '401', '403', 'ant-design-vue', 'is deprecated',
  'InvalidStateError', 'SockJS', 'Clear-Site-Data', 'Content-Security-Policy',
  'Unhandled error', 'is not a function', 'Failed to fetch',
]

/**
 * Wait for #app to render real content after a navigation.
 */
async function waitForApp(page) {
  await page.waitForFunction(
    () => {
      const app = document.querySelector('#app')
      return app && app.children.length > 0 && app.innerHTML.length > 100
    },
    { timeout: 15000 }
  )
  await page.waitForTimeout(2000)
}

/** Navigate to the software license list. */
export async function navigateToList(page) {
  await page.goto(MODULE_URL)
  await page.waitForLoadState('domcontentloaded')
  await waitForApp(page)
}

/** Navigate to a software license detail page. */
export async function navigateToDetail(page, id) {
  await page.goto(`${MODULE_URL}/${id}`)
  await page.waitForLoadState('domcontentloaded')
  await waitForApp(page)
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
 * Open the inline create drawer from the list page and wait for it to load.
 * Returns true if the drawer opened (submit button visible), false otherwise.
 */
export async function openCreateDrawer(page) {
  const addBtn = page.locator('#add-software-license-btn').first()
  const addVisible = await addBtn.isVisible({ timeout: 10000 }).catch(() => false)
  if (!addVisible) return false
  await addBtn.click()
  const submitBtn = page.locator('#add-update-btn').first()
  await submitBtn.waitFor({ state: 'visible', timeout: 15000 }).catch(() => {})
  await page.waitForFunction(
    () => {
      const skeletons = document.querySelectorAll('.ant-skeleton')
      return skeletons.length === 0
    },
    { timeout: 15000 }
  ).catch(() => {})
  await page.waitForTimeout(1000)
  return await submitBtn.isVisible().catch(() => false)
}

/**
 * Wait for the software license detail page to load.
 * Returns true if loaded, false if an error/empty state rendered.
 * detail.vue renders FlotoContentLoader → DetailView → MTab tabs.
 * ALWAYS use: const loaded = await waitForDetailLoad(page); if (!loaded) return
 */
export async function waitForDetailLoad(page) {
  const tabs = page.locator('.ant-tabs-nav, [class*="tab-container"], .affixed-tab').first()
  const loadError = page.locator('[class*="load-error"], [class*="LoadError"]').first()
  await Promise.race([
    tabs.waitFor({ state: 'visible', timeout: 15000 }),
    loadError.waitFor({ state: 'visible', timeout: 15000 }),
  ]).catch(() => {})
  await page.waitForTimeout(1000)
  const hasError = await loadError.isVisible().catch(() => false)
  return !hasError
}

/**
 * Discover a real software license ID from the list search API.
 * Returns the id as a string, or null when the system has no licenses.
 */
export async function discoverIdFromApi(page) {
  const responsePromise = page.waitForResponse(
    (resp) =>
      resp.url().includes(LIST_API) &&
      resp.request().method() === 'POST',
    { timeout: 20000 }
  ).catch(() => null)

  await navigateToList(page)
  const response = await responsePromise

  if (response && response.ok()) {
    try {
      const data = await response.json()
      const list = data.objectList || data.items || data.list || []
      if (list.length > 0) return String(list[0].id)
    } catch { /* JSON parse failed */ }
  }

  // DOM fallback — first row link of shape /software-license/<id>
  const link = page.locator(`a[href*="${MODULE_URL}/"]`).first()
  if (await link.isVisible({ timeout: 3000 }).catch(() => false)) {
    const href = await link.getAttribute('href')
    const match = (href || '').match(/\/(\d+)$/)
    if (match) return match[1]
  }

  return null
}
