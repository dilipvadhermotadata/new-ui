import { test, expect } from '@playwright/test'
import { navigateToList, assertNoJsErrors, LIST_API } from './purchase.fixture'
import { PurchaseListPage } from './PurchaseListPage'

/**
 * LIST PAGE TESTS — Dev Owned
 *
 * Source: views/list.vue — header title `tc('purchase', 2)` → "Purchase Orders",
 * FlotoSearchSelector + FlotoSearchBar (real backend), ExportDrawer, refresh.
 *
 * Accuracy: MCP-captured text in toContainText where derivable from source;
 *           test.skip (not if-guards) for config-dependent elements.
 *
 * ⚠️ MCP-UNVALIDATED — selectors derived from source. Tighten against the live
 *    DOM (search placeholders, refresh/export aria-labels, row-link shape).
 */
test.describe('Purchase — List Page (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateToList(page)
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('page header shows the Purchase Orders title', async ({ page }) => {
    const listPage = new PurchaseListPage(page)
    await expect(listPage.pageHeader).toBeVisible()
    await expect(listPage.pageHeader).toContainText(/Purchase Order/i)
  })

  test('search input is present and accepts input', async ({ page }) => {
    const listPage = new PurchaseListPage(page)
    const visible = await listPage.searchInput.isVisible({ timeout: 3000 }).catch(() => false)
    test.skip(!visible, 'Search input not present in this configuration')
    await expect(listPage.searchInput).toBeEnabled()
    await listPage.searchInput.fill('test')
    await expect(listPage.searchInput).toHaveValue('test')
    await listPage.searchInput.clear()
  })

  test('list container is visible', async ({ page }) => {
    const listPage = new PurchaseListPage(page)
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

  // ── Navigation ────────────────────────────────────────────────────────────

  test('clicking a row navigates to a purchase detail page', async ({ page }) => {
    const listPage = new PurchaseListPage(page)
    const rowCount = await listPage.getRowCount()
    test.skip(rowCount === 0, 'No rows — create purchase orders to enable navigation test')
    await listPage.clickRow(0)
    await expect(page).toHaveURL(/\/purchase\/\d+/)
  })

  test('refresh triggers a new search API call', async ({ page }) => {
    const listPage = new PurchaseListPage(page)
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

  // ── Toolbar ───────────────────────────────────────────────────────────────

  test('export control is present and enabled when rows exist', async ({ page }) => {
    const listPage = new PurchaseListPage(page)
    const rowCount = await listPage.getRowCount()
    // ExportDrawer renders only when (items || []).length > 0 (list.vue:38).
    test.skip(rowCount === 0, 'No rows — export control only renders with data')
    await expect(listPage.exportBtn).toBeEnabled()
  })

  test('page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateToList(page))
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Search by field value → verify only matching purchase orders shown
// QA: Filter by purchase status (ordered / received / closed) → count changes correctly
// QA: PRICE-ONLY FIELD FILTER — filtering / sorting by a cost field (attributes.costField
//     === 'true'). The cost-field metadata lives in the form definition and is only
//     resolved at runtime against the live config; the search-bar selector for a
//     price-only field could NOT be reliably derived from source, so this is a QA stub
//     rather than a guessed assertion. Verify the filter narrows the result set.
// QA: Export → file downloads with correct columns and data
// QA: Pagination → page 2 shows different purchase orders than page 1
// QA: Column selector → adding/removing a column persists across reload
