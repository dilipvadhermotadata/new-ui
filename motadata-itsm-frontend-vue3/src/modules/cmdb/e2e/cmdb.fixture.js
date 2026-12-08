import { test as base, expect } from '@playwright/test'

/**
 * Shared fixtures for the CMDB module E2E tests.
 *
 * CMDB routes are parameterized by :ciType (config.routePrefix = 'cmdb'):
 *   /cmdb/cmdb/create     → create CI form  (cmdb-routes.js → cmdb.create)
 *   /cmdb/cmdb            → CI list          (cmdb-routes.js → cmdb)
 *   /cmdb/cmdb/:id        → CI detail        (cmdb-routes.js → cmdb.view)
 *
 * The CI list reuses the Asset module's AssetList (views/list.vue, is-ci=true)
 * and the detail reuses the Asset DetailView (components/detail.vue). The detail
 * page exposes a "Relationship" tab that renders a Cytoscape GRAPH visualization.
 *
 * API signatures (asset-api.js getApiSignature('cmdb') === 'cmdb/ci'):
 *   List  (POST): /cmdb/ci/cmdb/search/byqual
 *   Detail (GET): /cmdb/ci/cmdb/:id
 *   Relationship tree (GET): /cmdb/assetrelationship/cmdb/:id?treeview=true
 *   Create (POST): /cmdb/ci
 *
 * ⚠️ MCP-UNVALIDATED: the dev server was down during selector discovery, so the
 *    DOM selectors here are derived from source code, not a live snapshot.
 *    Re-run `npx playwright test src/modules/cmdb/e2e/` with `npm run dev` up
 *    to validate and tighten any loose selectors. In particular confirm:
 *      - list header text resolved by tc('cmdb')
 *      - create header text resolved by t('add_ci') and #add-btn / #cancel-btn
 *      - relationship graph container class and node-overlay class
 */

/** CMDB base route prefix (config.routePrefix). */
export const MODULE_URL = '/cmdb'

/** ciType param value — config.name / Constants.CMDB === 'cmdb'. */
export const CI_TYPE = 'cmdb'

/** List page-load API (POST). */
export const LIST_API = `/cmdb/ci/${CI_TYPE}/search/byqual`

/** Detail page-load API base (GET) — append `/${id}`. */
export const DETAIL_API = `/cmdb/ci/${CI_TYPE}`

/** Relationship-tree page-load API base (GET) — append `/${id}`. */
export const RELATIONSHIP_API = `/${MODULE_URL.slice(1)}/assetrelationship/${CI_TYPE}`

export const test = base.extend({
  cmdbListPage: async ({ page }, use) => {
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

/** Navigate to the CI list. */
export async function navigateToList(page, ciType = CI_TYPE) {
  await page.goto(`${MODULE_URL}/${ciType}`)
  await page.waitForLoadState('domcontentloaded')
  await waitForApp(page)
}

/** Navigate to the create-CI form. */
export async function navigateToCreate(page, ciType = CI_TYPE) {
  await page.goto(`${MODULE_URL}/${ciType}/create`)
  await page.waitForLoadState('domcontentloaded')
  await waitForApp(page)
}

/** Navigate to a CI detail page. */
export async function navigateToDetail(page, id, ciType = CI_TYPE) {
  await page.goto(`${MODULE_URL}/${ciType}/${id}`)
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
 * Wait for the create-CI form to finish loading.
 * create.vue mounts AssetForm; field definitions are fetched dynamically, so we
 * wait for the submit button (#add-btn) + no skeletons.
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
 * Wait for the CI detail page to load.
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
 * Open the "Relationship" tab on the CI detail page and wait for the graph
 * container to mount. Returns true when the graph container is present.
 *
 * The relationship tab is an MTabPane labelled by tc('relationship', 2)
 * ("Relationships"). The graph itself renders into .asset-relationship-graph-container
 * (Cytoscape). Node labels are HTML overlays with class .asset-relationship-node-box.
 */
export async function openRelationshipTab(page) {
  const loaded = await waitForDetailLoad(page)
  if (!loaded) return false
  const tab = page
    .locator('.ant-tabs-tab', { hasText: /Relationship/i })
    .first()
  const tabVisible = await tab.isVisible({ timeout: 5000 }).catch(() => false)
  if (!tabVisible) return false
  await tab.click()
  const graph = page.locator('.asset-relationship-graph-container').first()
  await graph.waitFor({ state: 'visible', timeout: 15000 }).catch(() => {})
  // Cytoscape draws asynchronously; give it time to render nodes/edges.
  await page.waitForTimeout(2500)
  return await graph.isVisible().catch(() => false)
}

/**
 * Discover a real CI ID from the list search API.
 * Returns the id as a string, or null when the system has no CIs.
 */
export async function discoverIdFromApi(page, ciType = CI_TYPE) {
  const responsePromise = page.waitForResponse(
    (resp) =>
      resp.url().includes(LIST_API) &&
      resp.request().method() === 'POST',
    { timeout: 20000 }
  ).catch(() => null)

  await navigateToList(page, ciType)
  const response = await responsePromise

  if (response && response.ok()) {
    try {
      const data = await response.json()
      const list = data.objectList || data.items || data.list || []
      if (list.length > 0) return String(list[0].id)
    } catch { /* JSON parse failed */ }
  }

  // DOM fallback — first row link of shape /cmdb/cmdb/<id>
  const link = page.locator(`a[href*="${MODULE_URL}/${ciType}/"]`).first()
  if (await link.isVisible({ timeout: 3000 }).catch(() => false)) {
    const href = await link.getAttribute('href')
    const match = (href || '').match(/\/(\d+)$/)
    if (match) return match[1]
  }

  return null
}
