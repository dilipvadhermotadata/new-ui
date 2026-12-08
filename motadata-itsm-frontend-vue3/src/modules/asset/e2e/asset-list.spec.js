import { test, expect } from '@playwright/test'
import { navigateToList, assertNoJsErrors, LIST_API } from './asset.fixture'
import { AssetListPage } from './AssetListPage'

/**
 * LIST PAGE TESTS — Dev Owned
 *
 * Accuracy: MCP-captured text in toContainText where known; test.skip (not
 *           if-guards) for config-dependent elements.
 *
 * ⚠️ MCP-UNVALIDATED — selectors derived from source. Tighten against the live
 *    DOM (search placeholder, refresh/export buttons, bulk-action trigger).
 */
test.describe('Asset — List Page (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateToList(page)
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('page header shows the asset type title', async ({ page }) => {
    const listPage = new AssetListPage(page)
    await expect(listPage.pageHeader).toBeVisible()
    await expect(listPage.pageHeader).toContainText(/Hardware Asset/i)
  })

  test('search input is present and accepts input', async ({ page }) => {
    const listPage = new AssetListPage(page)
    const visible = await listPage.searchInput.isVisible({ timeout: 3000 }).catch(() => false)
    test.skip(!visible, 'Search selector not present in this configuration')
    await expect(listPage.searchInput).toBeEnabled()
    await listPage.searchInput.fill('test')
    await expect(listPage.searchInput).toHaveValue('test')
    await listPage.searchInput.clear()
  })

  test('list container is visible', async ({ page }) => {
    const listPage = new AssetListPage(page)
    await expect(listPage.table).toBeVisible()
  })

  // ── API Integration ───────────────────────────────────────────────────────

  test('page-load search API fires and returns 200', async ({ page }) => {
    const responsePromise = page.waitForResponse(
      (resp) => resp.url().includes(LIST_API) && resp.request().method() === 'POST',
      { timeout: 20000 }
    ).catch(() => null)

    await navigateToList(page)
    const response = await responsePromise
    expect(response).not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  test('list renders rows when API returns data', async ({ page }) => {
    const listPage = new AssetListPage(page)
    await page.waitForTimeout(2000)
    const count = await listPage.getRowCount()
    // Asset list is a high-volume module — seed data expected in the test env.
    expect(count).toBeGreaterThan(0)
  })

  // ── Navigation ────────────────────────────────────────────────────────────

  test('clicking a row navigates to an asset detail page', async ({ page }) => {
    const listPage = new AssetListPage(page)
    const rowCount = await listPage.getRowCount()
    test.skip(rowCount === 0, 'No rows — create assets to enable navigation test')
    await listPage.clickRow(0)
    await expect(page).toHaveURL(/\/asset\/asset_hardware\/\d+/)
  })

  test('refresh triggers a new search API call', async ({ page }) => {
    const listPage = new AssetListPage(page)
    const refreshVisible = await listPage.refreshBtn.isVisible({ timeout: 3000 }).catch(() => false)
    test.skip(!refreshVisible, 'Refresh button not present')

    const responsePromise = page.waitForResponse(
      (resp) => resp.url().includes(LIST_API) && resp.request().method() === 'POST',
      { timeout: 15000 }
    ).catch(() => null)

    await listPage.refreshBtn.click()
    const response = await responsePromise
    expect(response).not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  // ── Bulk Actions ──────────────────────────────────────────────────────────

  test('row checkboxes match row count', async ({ page }) => {
    const listPage = new AssetListPage(page)
    const rowCount = await listPage.getRowCount()
    test.skip(rowCount === 0, 'No data rows — create assets to enable bulk-action tests')
    const checkboxCount = await listPage.rowCheckboxes.count()
    expect(checkboxCount).toBe(rowCount)
  })

  test('selecting a row reveals a bulk action control', async ({ page }) => {
    const listPage = new AssetListPage(page)
    const rowCount = await listPage.getRowCount()
    test.skip(rowCount === 0, 'No data rows')
    await listPage.selectRow(0)
    const actionVisible = await listPage.takeActionTrigger.isVisible({ timeout: 3000 }).catch(() => false)
    const unselectVisible = await listPage.unselectBtn.isVisible({ timeout: 3000 }).catch(() => false)
    expect(actionVisible || unselectVisible).toBeTruthy()
  })

  // ── Toolbar ───────────────────────────────────────────────────────────────

  test('export control is present and enabled', async ({ page }) => {
    const listPage = new AssetListPage(page)
    const visible = await listPage.exportBtn.isVisible({ timeout: 3000 }).catch(() => false)
    test.skip(!visible, 'Export control not available in this configuration')
    await expect(listPage.exportBtn).toBeEnabled()
  })

  test('page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateToList(page))
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Search by field value → verify only matching assets shown
// QA: Filter by status / asset state → verify count changes correctly
// QA: Bulk action (allocate / reconcile / scan) executes on selected rows
// QA: Export → file downloads with correct columns and data
// QA: Pagination → page 2 shows different assets than page 1
// QA: Generate / scan barcode + QR code flows
