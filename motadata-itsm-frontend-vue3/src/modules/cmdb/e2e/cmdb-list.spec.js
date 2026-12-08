import { test, expect } from '@playwright/test'
import { navigateToList, assertNoJsErrors, LIST_API } from './cmdb.fixture'
import { CmdbListPage } from './CmdbListPage'

/**
 * LIST PAGE TESTS — Dev Owned
 *
 * The CI list (cmdb/views/list.vue) shows a CI-type hierarchy on the left and
 * the reused Asset table on the right. Search is a plain MInput that filters
 * the CI-type tree, NOT a FlotoSearchBar.
 *
 * ⚠️ MCP-UNVALIDATED — selectors derived from source. Tighten against the live
 *    DOM (header text, table container, refresh/export buttons).
 */
test.describe('CMDB — List Page (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateToList(page)
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('page header renders the CMDB title', async ({ page }) => {
    const listPage = new CmdbListPage(page)
    await expect(listPage.pageHeader).toBeVisible()
    await expect(listPage.pageHeader).toContainText(/CMDB|Configuration/i)
  })

  test('CI-type hierarchy tree is visible', async ({ page }) => {
    const listPage = new CmdbListPage(page)
    await expect(listPage.ciTypeTree).toBeVisible()
  })

  test('CI-type search input is present and accepts input', async ({ page }) => {
    const listPage = new CmdbListPage(page)
    const visible = await listPage.searchInput.isVisible({ timeout: 3000 }).catch(() => false)
    test.skip(!visible, 'Search selector not present in this configuration')
    await expect(listPage.searchInput).toBeEnabled()
    await listPage.searchInput.fill('test')
    await expect(listPage.searchInput).toHaveValue('test')
    await listPage.searchInput.clear()
  })

  test('CI list table is visible', async ({ page }) => {
    const listPage = new CmdbListPage(page)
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

  test('clicking a row navigates to a CI detail page', async ({ page }) => {
    const listPage = new CmdbListPage(page)
    const rowCount = await listPage.getRowCount()
    test.skip(rowCount === 0, 'No rows — create CIs to enable navigation test')
    await listPage.clickRow(0)
    await expect(page).toHaveURL(/\/cmdb\/cmdb\/\d+/)
  })

  test('refresh triggers a new search API call', async ({ page }) => {
    const listPage = new CmdbListPage(page)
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
    const listPage = new CmdbListPage(page)
    const rowCount = await listPage.getRowCount()
    test.skip(rowCount === 0, 'No data rows — create CIs to enable bulk-action tests')
    const checkboxCount = await listPage.rowCheckboxes.count()
    expect(checkboxCount).toBe(rowCount)
  })

  // ── Toolbar ───────────────────────────────────────────────────────────────

  test('export control is present and enabled', async ({ page }) => {
    const listPage = new CmdbListPage(page)
    const visible = await listPage.exportBtn.isVisible({ timeout: 3000 }).catch(() => false)
    test.skip(!visible, 'Export control not available in this configuration')
    await expect(listPage.exportBtn).toBeEnabled()
  })

  test('page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateToList(page))
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Filter CI-type tree → only matching CI types remain visible
// QA: Switch CI type → right-hand list reloads with that type's CIs
// QA: Bulk action (relate / archive / update) executes on selected CIs
// QA: Export → file downloads with correct columns and data
// QA: Pagination → page 2 shows different CIs than page 1
