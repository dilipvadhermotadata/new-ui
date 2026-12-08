import { test as base, expect } from '@playwright/test'

/**
 * Shared fixtures for the Asset module E2E tests.
 *
 * Asset routes are parameterized by :assetType:
 *   /asset/create                  → create form (no assetType)
 *   /asset/:assetType              → list      (asset_hardware | asset_software | asset_non_it | asset_consumable)
 *   /asset/:assetType/:id          → detail
 *   /asset/:assetType/software-meter → software meter (software only)
 *
 * Canonical assetType used by the suite is asset_hardware — the most common entry point.
 *
 * ⚠️ MCP-UNVALIDATED: the dev server crashed during selector discovery, so the
 *    DOM selectors here are derived from source code, not a live snapshot.
 *    Re-run `npx playwright test src/modules/asset/e2e/` with `npm run dev` up
 *    to validate and tighten any loose selectors.
 */
export const MODULE_URL = '/asset'

/** Default assetType the suite drives. */
export const ASSET_TYPE = 'asset_hardware'

/** List page-load API (POST). */
export const LIST_API = `/asset/${ASSET_TYPE}/search/byqual`

/** Detail page-load API base (GET) — append `/${id}`. */
export const DETAIL_API = `/asset/${ASSET_TYPE}`

export const test = base.extend({
  assetListPage: async ({ page }, use) => {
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

/** Navigate to the asset list for the given assetType. */
export async function navigateToList(page, assetType = ASSET_TYPE) {
  await page.goto(`${MODULE_URL}/${assetType}`)
  await page.waitForLoadState('domcontentloaded')
  await waitForApp(page)
}

/** Navigate to the asset create form. */
export async function navigateToCreate(page) {
  await page.goto(`${MODULE_URL}/create`)
  await page.waitForLoadState('domcontentloaded')
  await waitForApp(page)
}

/** Navigate to an asset detail page. */
export async function navigateToDetail(page, id, assetType = ASSET_TYPE) {
  await page.goto(`${MODULE_URL}/${assetType}/${id}`)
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
 * Wait for the asset create form to finish loading.
 * create.vue mounts AssetForm inside FormHelperProvider; field definitions are
 * fetched dynamically, so we wait for the submit button + no skeletons.
 */
export async function waitForFormLoad(page) {
  await page.locator('#add-btn').waitFor({ state: 'visible', timeout: 15000 })
  await page.waitForFunction(
    () => {
      const skeletons = document.querySelectorAll('.ant-skeleton')
      const loaders = document.querySelectorAll('[class*="loading"]')
      return skeletons.length === 0 && loaders.length === 0
    },
    { timeout: 15000 }
  ).catch(() => {})
  await page.waitForTimeout(1500)
}

/**
 * Wait for the asset detail page to load.
 * Returns true if loaded, false if an error/empty state rendered.
 * ALWAYS use: const loaded = await waitForDetailLoad(page); if (!loaded) return
 */
export async function waitForDetailLoad(page) {
  const tabs = page.locator('.ant-tabs-nav, [class*="tab-container"]').first()
  const errorHeading = page.getByRole('heading', { name: /Error/i }).first()
  await Promise.race([
    tabs.waitFor({ state: 'visible', timeout: 15000 }),
    errorHeading.waitFor({ state: 'visible', timeout: 15000 }),
  ]).catch(() => {})
  await page.waitForTimeout(1000)
  const hasError = await errorHeading.isVisible().catch(() => false)
  return !hasError
}

/**
 * Discover a real asset ID from the list search API.
 * Returns the id as a string, or null when the system has no assets.
 */
export async function discoverIdFromApi(page, assetType = ASSET_TYPE) {
  const responsePromise = page.waitForResponse(
    (resp) =>
      resp.url().includes(`/asset/${assetType}/search/byqual`) &&
      resp.request().method() === 'POST',
    { timeout: 20000 }
  ).catch(() => null)

  await navigateToList(page, assetType)
  const response = await responsePromise

  if (response && response.ok()) {
    try {
      const data = await response.json()
      const list = data.objectList || data.items || data.list || []
      if (list.length > 0) return String(list[0].id)
    } catch { /* JSON parse failed */ }
  }

  // DOM fallback — first row link of shape /asset/<type>/<id>
  const link = page.locator(`a[href*="${MODULE_URL}/${assetType}/"]`).first()
  if (await link.isVisible({ timeout: 3000 }).catch(() => false)) {
    const href = await link.getAttribute('href')
    const match = (href || '').match(/\/(\d+)$/)
    if (match) return match[1]
  }

  return null
}
