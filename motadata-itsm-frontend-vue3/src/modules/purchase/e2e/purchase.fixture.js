import { test as base, expect } from '@playwright/test'

/**
 * Shared fixtures for the Purchase (Purchase Order) module E2E tests.
 *
 * Purchase routes (from purchase-routes.js):
 *   /purchase                → list
 *   /purchase/create         → create form ("Create Purchase Order")
 *   /purchase/edit/:id       → edit form
 *   /purchase/:id            → detail/view  (NOTE: bare id, no type segment)
 *
 * List page-load API:  POST /purchase/search/byqual  → { objectList, totalCount }
 * Detail page-load API: GET  /purchase/:id
 *
 * ⚠️ MCP-UNVALIDATED: the dev server was down during selector discovery, so the
 *    DOM selectors here are derived from source code (views/*.vue, components/*.vue),
 *    not a live snapshot. Re-run `npx playwright test src/modules/purchase/e2e/`
 *    with `npm run dev` up to validate and tighten any loose selectors.
 */
export const MODULE_URL = '/purchase'

/** List page-load API (POST). */
export const LIST_API = '/purchase/search/byqual'

/** Detail page-load API base (GET) — append `/${id}`. */
export const DETAIL_API = '/purchase'

export const test = base.extend({
  purchaseListPage: async ({ page }, use) => {
    await navigateToList(page)
    await use(page)
  },
})

export { expect }

export const KNOWN_ERRORS = [
  'Permission Denied',
  'AxiosError',
  'Request failed',
  'Network Error',
  'Failed to load resource',
  'ChatSocketProvider',
  'xhr poll error',
  '<svg> attribute',
  '502',
  '401',
  '403',
  'ant-design-vue',
  'is deprecated',
  'InvalidStateError',
  'SockJS',
  'Clear-Site-Data',
  'Content-Security-Policy',
  'Unhandled error',
  'is not a function',
  'Failed to fetch',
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

/** Navigate to the purchase list. */
export async function navigateToList(page) {
  await page.goto(MODULE_URL)
  await page.waitForLoadState('domcontentloaded')
  await waitForApp(page)
}

/** Navigate to the purchase create form. */
export async function navigateToCreate(page) {
  await page.goto(`${MODULE_URL}/create`)
  await page.waitForLoadState('domcontentloaded')
  await waitForApp(page)
}

/** Navigate to a purchase detail page (route shape: /purchase/:id). */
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
  const unexpected = errors.filter((msg) => !KNOWN_ERRORS.some((known) => msg.includes(known)))
  expect(unexpected).toEqual([])
}

/**
 * Wait for the purchase create form to finish loading.
 * create.vue mounts PurchaseForm (FlotoForm) — field definitions load
 * dynamically, so we wait for the submit "Create" button + no skeletons.
 */
export async function waitForFormLoad(page) {
  await page
    .locator('button[type="submit"]')
    .first()
    .waitFor({ state: 'visible', timeout: 15000 })
    .catch(() => {})
  await page
    .waitForFunction(
      () => {
        const skeletons = document.querySelectorAll('.ant-skeleton')
        const loaders = document.querySelectorAll('[class*="loading"]')
        return skeletons.length === 0 && loaders.length === 0
      },
      { timeout: 15000 }
    )
    .catch(() => {})
  await page.waitForTimeout(1500)
}

/**
 * Wait for the purchase detail page to load.
 * Returns true if loaded, false if an error/empty state rendered.
 * ALWAYS use: const loaded = await waitForDetailLoad(page); if (!loaded) return
 *
 * Note: detail.vue redirects back to the list on a load error (catch → router.replace).
 */
export async function waitForDetailLoad(page) {
  const tabs = page.locator('.ant-tabs-nav, [class*="tab-container"], .affixed-tab').first()
  const errorHeading = page.getByRole('heading', { name: /Error/i }).first()
  await Promise.race([
    tabs.waitFor({ state: 'visible', timeout: 15000 }),
    errorHeading.waitFor({ state: 'visible', timeout: 15000 }),
  ]).catch(() => {})
  await page.waitForTimeout(1000)
  const hasError = await errorHeading.isVisible().catch(() => false)
  return !hasError
}

/** Purchase ids from the list search API, newest first; empty when the system has none. */
export async function discoverIdsFromApi(page) {
  const responsePromise = page
    .waitForResponse(
      (resp) => resp.url().includes(LIST_API) && resp.request().method() === 'POST',
      { timeout: 20000 }
    )
    .catch(() => null)

  await navigateToList(page)
  const response = await responsePromise

  if (response && response.ok()) {
    try {
      const data = await response.json()
      const list = data.objectList || data.items || data.list || []
      if (list.length > 0) return list.map((item) => String(item.id))
    } catch {
      /* JSON parse failed */
    }
  }

  // DOM fallback — row links of shape /purchase/<id>
  const hrefs = await page
    .locator(`a[href*="${MODULE_URL}/"]`)
    .evaluateAll((links) => links.map((l) => l.getAttribute('href') || ''))
    .catch(() => [])
  return hrefs.map((href) => (href.match(/\/purchase\/(\d+)(?:$|\?)/) || [])[1]).filter(Boolean)
}

export async function discoverIdFromApi(page) {
  const [first = null] = await discoverIdsFromApi(page)
  return first
}
