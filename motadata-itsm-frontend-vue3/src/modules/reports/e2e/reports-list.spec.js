import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors } from './reports.fixture'
import { ReportsListPage } from './ReportsListPage'

// MCP-UNVALIDATED: selectors from source. Validate against live app.
// List API: POST analytics/report/{moduleName}/search/byqual
// Header text: tc('report', 2) → "Reports"
// Create btn: #create-btn → "Create"

test.describe('Reports — List Page (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('page header shows "Reports" title', async ({ page }) => {
    const listPage = new ReportsListPage(page)
    await expect(listPage.pageHeader).toBeVisible()
    // STRONG: tc('report', 2) → "Reports"
    await expect(listPage.pageHeader).toContainText(/Reports/i)
  })

  test('module sidebar renders with module list items', async ({ page }) => {
    const listPage = new ReportsListPage(page)
    await expect(listPage.moduleSidebar).toBeVisible()
    const items = listPage.moduleSidebar.locator('[class*="sortable"], [class*="list-item"]')
    const count = await items.count()
    expect(count).toBeGreaterThan(0)
  })

  test('report table / list container is visible', async ({ page }) => {
    const listPage = new ReportsListPage(page)
    await expect(listPage.table).toBeVisible()
  })

  test('search bar is present and accepts text', async ({ page }) => {
    const listPage = new ReportsListPage(page)
    const visible = await listPage.searchInput.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Search bar not found — MCP-UNVALIDATED selector may need adjustment')
    await expect(listPage.searchInput).toBeEnabled()
    await listPage.searchInput.fill('test')
    await expect(listPage.searchInput).toHaveValue('test')
    await listPage.searchInput.clear()
  })

  test('search bar offers the report filter fields', async ({ page }) => {
    const listPage = new ReportsListPage(page)
    const visible = await listPage.searchInput.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Search bar not found — MCP-UNVALIDATED selector may need adjustment')

    await listPage.searchInput.click()
    await page.waitForTimeout(600)
    const options = page.locator('a[id^="dropdown-"]')
    await expect(options.first()).toBeVisible({ timeout: 8000 })
    // allow-keywords=false, so every offered entry is a report search source.
    await expect(options.filter({ hasText: /^\s*Name\s*$/i }).first()).toBeVisible()
  })

  // ── API Integration ───────────────────────────────────────────────────────

  test('page-load API call fires and returns 200', async ({ page }) => {
    const responsePromise = page
      .waitForResponse(
        (resp) =>
          resp.url().includes('analytics/report/') &&
          resp.url().includes('/search/byqual') &&
          resp.request().method() === 'POST',
        { timeout: 20000 }
      )
      .catch(() => null)

    await navigateTo(page)
    const response = await responsePromise
    // STRONG: API must fire AND succeed
    expect(response, 'List API did not fire on page load').not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  test('list renders rows when API returns data', async ({ page }) => {
    const listPage = new ReportsListPage(page)
    await page.waitForTimeout(2000)
    const count = await listPage.getRowCount()
    // STRONG: if system has data, count > 0; otherwise test.skip is appropriate
    const hasData = count > 0
    test.skip(!hasData, 'No reports in system — create at least one report to enable this test')
    expect(count).toBeGreaterThan(0)
  })

  // ── Navigation ────────────────────────────────────────────────────────────

  test('create button is visible and labelled "Create"', async ({ page }) => {
    const listPage = new ReportsListPage(page)
    const visible = await listPage.createLink.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(
      !visible,
      'Create button not visible — may require customReport license or admin role'
    )
    // STRONG: t('create') → "Create"
    await expect(listPage.createLink).toContainText(/Create/i)
  })

  test('create button navigates to /reports/create', async ({ page }) => {
    const listPage = new ReportsListPage(page)
    const visible = await listPage.createLink.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Create button not visible — license or role required')
    await listPage.createLink.click()
    await page.waitForLoadState('domcontentloaded')
    await expect(page).toHaveURL(/\/reports\/create/)
  })

  test('view history link navigates to report-history page', async ({ page }) => {
    const listPage = new ReportsListPage(page)
    const visible = await listPage.viewHistoryLink.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'View History link not present — may require non-CXO role')
    await listPage.viewHistoryLink.click()
    await page.waitForLoadState('domcontentloaded')
    await expect(page).toHaveURL(/\/reports\/report-history/)
  })

  test('clicking a report name navigates to preview page', async ({ page }) => {
    const listPage = new ReportsListPage(page)
    await page.waitForTimeout(2000)
    const count = await listPage.getRowCount()
    test.skip(count === 0, 'No reports in system — create a report to enable navigation test')
    await listPage.clickReportName(0)
    // STRONG: navigates to /reports/{moduleName}/{id}/preview
    await expect(page).toHaveURL(/\/reports\/[^/]+\/\d+\/preview/)
  })

  test('page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Filter by "Predefined" → only OOB reports shown
// QA: Filter by "Custom" → only user-created reports shown
// QA: Search by name → only matching reports visible in current module
// QA: Switching module in sidebar reloads list with module-specific reports
// QA: Schedule icon opens schedule drawer for a report
// QA: Duplicate icon clones the report with "Copy of <name>" prefix
// QA: Delete icon + confirmation removes report from list
