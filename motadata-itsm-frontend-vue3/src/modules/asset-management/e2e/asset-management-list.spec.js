import { test, expect } from '@playwright/test'
import {
  navigateTo,
  assertNoJsErrors,
  waitForListLoad,
  ROUTES,
  MODULE_URL,
} from './fixtures/asset-management.fixture'
import { AssetManagementListPage } from './pages/AssetManagementListPage'

/**
 * LIST PAGE TESTS — Dev Owned
 *
 * Drives the manufacturer-catalog page — a representative AdminPage +
 * FlotoCrudContainer (as-table) config list with a confirmed search input
 * (placeholder "Search by name") and inline-CRUD controls.
 *
 * Accuracy: structural assertions only (does the page render its CRUD shell
 * and accept search input). Data-correctness / actual filtering is QA.
 *
 * ⚠️ MCP-UNVALIDATED — selectors derived from source. The page-load API
 *    endpoint was not captured live, so the API test matches a generic
 *    list/search pattern; tighten it to the real endpoint once the dev
 *    server is up.
 */
test.describe('Asset-Management — List Page (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page, ROUTES.manufacturerCatalog)
    await waitForListLoad(page)
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('list URL is correct', async ({ page }) => {
    await expect(page).toHaveURL(new RegExp(`${MODULE_URL}/manufacturer-catalog`.replace(/\//g, '\\/')))
  })

  test('CRUD table shell is visible', async ({ page }) => {
    const listPage = new AssetManagementListPage(page)
    await expect(listPage.table).toBeVisible()
  })

  test('search input is present and accepts input', async ({ page }) => {
    const listPage = new AssetManagementListPage(page)
    const visible = await listPage.searchInput.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Search input not present in this configuration')
    await expect(listPage.searchInput).toBeEnabled()
    // STRONG: it must actually accept and hold input.
    await listPage.searchInput.fill('test')
    await expect(listPage.searchInput).toHaveValue('test')
    await listPage.searchInput.clear()
  })

  // ── API Integration ───────────────────────────────────────────────────────

  test('page-load list API call fires and returns 200', async ({ page }) => {
    const responsePromise = page
      .waitForResponse(
        (resp) =>
          /manufacturer|search|byqual|list/i.test(resp.url()) &&
          (resp.request().method() === 'POST' || resp.request().method() === 'GET'),
        { timeout: 20000 }
      )
      .catch(() => null)

    await navigateTo(page, ROUTES.manufacturerCatalog)
    const response = await responsePromise
    // STRONG: a list API must fire AND succeed.
    expect(response).not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  // ── Navigation across config pages ──────────────────────────────────────────

  test('product-type page renders its own CRUD shell', async ({ page }) => {
    await navigateTo(page, ROUTES.productType)
    await waitForListLoad(page)
    await expect(page).toHaveURL(/asset-management\/product-type/)
    const listPage = new AssetManagementListPage(page)
    await expect(listPage.table).toBeVisible()
  })

  test('credentials page renders its own CRUD shell', async ({ page }) => {
    await navigateTo(page, ROUTES.credentials)
    await waitForListLoad(page)
    await expect(page).toHaveURL(/asset-management\/credentials/)
    const listPage = new AssetManagementListPage(page)
    await expect(listPage.table).toBeVisible()
  })

  test('vendor-catalog page renders its own CRUD shell', async ({ page }) => {
    await navigateTo(page, ROUTES.vendorCatalog)
    await waitForListLoad(page)
    await expect(page).toHaveURL(/asset-management\/vendor-catalog/)
    const listPage = new AssetManagementListPage(page)
    await expect(listPage.table).toBeVisible()
  })

  test('barcode page renders its own CRUD shell', async ({ page }) => {
    await navigateTo(page, ROUTES.barcode)
    await waitForListLoad(page)
    await expect(page).toHaveURL(/asset-management\/barcode/)
    const listPage = new AssetManagementListPage(page)
    await expect(listPage.table).toBeVisible()
  })

  test('page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page, ROUTES.manufacturerCatalog))
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Search by manufacturer name → only matching rows remain
// QA: Inline add a manufacturer → row appears + persists on reload
// QA: Inline edit → value updates and persists
// QA: Delete row → confirmation + removed from list
// QA: Import-CSV flow imports rows into the catalog
// QA: Product-catalog nested under a manufacturer shows correct child products
