import { test as base, expect } from '@playwright/test'

/**
 * Shared fixtures for the Asset-Management (config / setup) module E2E tests.
 *
 * This is the asset CONFIGURATION module — asset types, product / vendor /
 * manufacturer catalogs, barcode & QR config, discovery, credentials, warranty
 * sync, IP-range location, software rules, etc. It is NOT the asset inventory
 * module (src/modules/asset/).
 *
 * Routing: the module is registered with `directRoutesAvailable: false`, so its
 * routes are mounted as children of `/admin` (admin-routes.js) under the
 * module routePrefix `asset-management`. Full URLs therefore look like:
 *   /admin/asset-management/asset-types
 *   /admin/asset-management/manufacturer-catalog
 *   /admin/asset-management/asset-types/create
 *
 * Page shapes in this module:
 *   - Most "list" pages are inline-edit CRUD (AdminPage + FlotoCrudContainer /
 *     HierarchyExplorer) — there is NO separate detail route for them. Create /
 *     edit happens inline (drawer / panel) with #update-add-btn / #cancel-btn.
 *   - A handful of entities have real create/edit forms on their own routes
 *     (asset-type, asset-movement, manage-baseline, warranty-sync,
 *     asset-configuration). Those use FlotoFixedView + FlotoPageHeader with
 *     #create-btn / #cancel-btn.
 *
 * ⚠️ MCP-UNVALIDATED: the dev server was not running during selector discovery,
 *    so every DOM selector here is derived from source code, not a live
 *    snapshot. Re-run with `npm run dev` up to validate and tighten selectors,
 *    and to fill in real page-load API endpoints in the *-list spec.
 */

/** Admin base + module prefix. Every route below is relative to this. */
export const MODULE_URL = '/admin/asset-management'

/**
 * Route map (sub-path → relative to MODULE_URL). Used by the smoke spec to
 * sweep every route, and by other specs to target a specific page.
 * Keys mirror the route `name` suffix in asset-management-routes.js.
 */
export const ROUTES = {
  // Asset / CI types
  assetTypes: 'asset-types',
  ciTypes: 'ci-types',
  assetTypeCreate: 'asset-types/create',
  customFields: 'asset-types/custom-fileds',
  createSyncRule: 'asset-types/create-sync-rule',
  // Groups
  assetGroup: 'asset-group',
  ciGroup: 'ci-group',
  // Software
  softwareCategory: 'software-category',
  softwareType: 'software-type',
  softwareRules: 'software-rules',
  // Discovery & agents
  snmpCustomProperties: 'snmp-custom-properties',
  ipRangeLocation: 'ip-range-location',
  discovery: 'discovery',
  agent: 'agent',
  endpointManagement: 'endpoint-management',
  assetRelationshipTypes: 'asset-relationship-types',
  credentials: 'credentials',
  // Asset movement
  assetMovement: 'asset-movement',
  movementTransferCreate: 'asset-movement/assettransfer',
  movementToRepairCreate: 'asset-movement/assettorepair',
  movementFromRepairCreate: 'asset-movement/assetfromrepair',
  // Manage baseline
  manageBaseline: 'manage-baseline',
  baselineCreate: 'manage-baseline/create',
  // Wake on LAN
  wakeOnLan: 'wake-on-lan',
  wolSchedulerCreate: 'wake-on-lan-scheduler/create',
  // Asset configuration
  assetConfiguration: 'asset-configuration',
  // Other
  rdpConfiguration: 'rdp-configuration',
  barcode: 'barcode',
  qrcode: 'qrcode',
  deploymentPolicy: 'deployment-policy',
  geolocation: 'geolocation',
  // Supplier management
  manufacturerCatalog: 'manufacturer-catalog',
  productType: 'product-type',
  productCatalog: 'product-catalog',
  vendorCatalog: 'vendor-catalog',
  warrantySync: 'warranty-sync',
  warrantySyncCreate: 'warranty-sync/create',
  eoslSyncSetting: 'eosl-sync-setting',
}

/**
 * The subset of routes covered by the smoke sweep. Includes every distinct
 * page (list / settings / create-form). The :id edit / view routes are
 * exercised indirectly via navigation tests, not the static sweep.
 */
export const SMOKE_ROUTES = ROUTES

export const test = base.extend({
  assetMgmtPage: async ({ page }, use) => {
    await navigateTo(page, ROUTES.assetTypes)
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

/** Wait for #app to render real content after a navigation. */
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

/**
 * Navigate to a module sub-path (relative to MODULE_URL).
 * Pass a value from ROUTES, e.g. navigateTo(page, ROUTES.manufacturerCatalog).
 * Pass no subPath to land on the module root (redirects to asset types).
 */
export async function navigateTo(page, subPath) {
  const url = subPath ? `${MODULE_URL}/${subPath}` : MODULE_URL
  await page.goto(url)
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
 * Wait for a FlotoFixedView create form (asset-type / movement / baseline /
 * warranty-sync) to finish loading — the submit button is #create-btn and we
 * additionally wait out any skeletons.
 */
export async function waitForFormLoad(page) {
  await page.locator('#create-btn').waitFor({ state: 'visible', timeout: 15000 })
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
 * Wait for an AdminPage list / settings page (FlotoCrudContainer or
 * HierarchyExplorer) to finish its initial load — skeletons gone.
 */
export async function waitForListLoad(page) {
  await page
    .waitForFunction(
      () => {
        const skeletons = document.querySelectorAll('.ant-skeleton')
        return skeletons.length === 0
      },
      { timeout: 15000 }
    )
    .catch(() => {})
  await page.waitForTimeout(1000)
}
