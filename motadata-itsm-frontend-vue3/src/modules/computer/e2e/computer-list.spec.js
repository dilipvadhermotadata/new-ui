import { test, expect } from '@playwright/test'
import {
  navigateTo,
  assertNoJsErrors,
  SEARCH_API,
  CONFIG_TYPE,
} from './computer.fixture'
import { ComputerListPage } from './ComputerListPage'

/**
 * LIST PAGE TESTS — Dev Owned
 *
 * Accuracy:
 *   - URL pinned with toHaveURL
 *   - API integration: POST /endpoint/search/byqual must fire + 200
 *   - Navigation: row NAME link → /computer/<configType>/:id
 *     (the full-row @select-item targets a broken agent.view route — see QA stub)
 *   - Toolbar: refresh present; export/download visible only with data
 */
test.describe('Computer — List Page (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('list page lands on /computer/<configType>', async ({ page }) => {
    await expect(page).toHaveURL(new RegExp(`/computer/${CONFIG_TYPE}/?$`))
  })

  test('page header is visible', async ({ page }) => {
    const listPage = new ComputerListPage(page)
    await expect(listPage.pageHeader).toBeVisible()
  })

  test('search bar is present and accepts input', async ({ page }) => {
    const listPage = new ComputerListPage(page)
    await expect(listPage.searchInput).toBeVisible()
    await expect(listPage.searchInput).toBeEnabled()
    await listPage.searchInput.fill('test')
    await expect(listPage.searchInput).toHaveValue('test')
    await listPage.searchInput.clear()
  })

  test('refresh button is visible in the toolbar', async ({ page }) => {
    const listPage = new ComputerListPage(page)
    await expect(listPage.refreshBtn).toBeVisible()
  })

  test('list container renders either data rows or "No Data Found"', async ({
    page,
  }) => {
    const listPage = new ComputerListPage(page)
    await expect
      .poll(
        async () => {
          const rowCount = await listPage.getRowCount()
          const noData = await listPage.hasNoData()
          return rowCount > 0 || noData
        },
        {
          message:
            'Expected either ≥1 data row or the "No Data Found" empty state within 15s',
          timeout: 15000,
        }
      )
      .toBe(true)
  })

  // ── API Integration ───────────────────────────────────────────────────────

  test('page-load search API fires and returns 200', async ({ page }) => {
    const responsePromise = page
      .waitForResponse(
        (resp) =>
          resp.url().includes(SEARCH_API) &&
          resp.request().method() === 'POST',
        { timeout: 20000 }
      )
      .catch(() => null)

    await navigateTo(page)
    const response = await responsePromise
    expect(
      response,
      'POST /endpoint/search/byqual did not fire'
    ).not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  // ── Toolbar (data-dependent) ──────────────────────────────────────────────

  test('export and download controls appear when the list has data', async ({
    page,
  }) => {
    const listPage = new ComputerListPage(page)
    const rowCount = await listPage.getRowCount()
    test.skip(
      rowCount === 0,
      'No data — ExportDrawer/ExportButton only render when items.length > 0 (list.vue:51, 78)'
    )
    await expect(listPage.exportIcon).toBeVisible()
    await expect(listPage.downloadIcon).toBeVisible()
  })

  test('saved-search selector is visible in the toolbar', async ({ page }) => {
    const listPage = new ComputerListPage(page)
    await expect(listPage.searchSelector).toBeVisible()
  })

  // ── Navigation ────────────────────────────────────────────────────────────

  test('clicking a row name navigates to /computer/<configType>/:id', async ({
    page,
  }) => {
    const listPage = new ComputerListPage(page)
    await Promise.race([
      page
        .locator('table tbody tr')
        .first()
        .waitFor({ state: 'visible', timeout: 15000 })
        .catch(() => {}),
      listPage.noDataHeading
        .waitFor({ state: 'visible', timeout: 15000 })
        .catch(() => {}),
    ])
    const rowCount = await listPage.getRowCount()
    test.skip(
      rowCount === 0,
      'No endpoints in this environment — enroll an agent to enable this test'
    )
    await listPage.clickFirstRowName()
    // STRONG: numeric id appended to the configType path.
    await expect(page).toHaveURL(
      new RegExp(`/computer/${CONFIG_TYPE}/\\d+`)
    )
  })

  // ── Console hygiene ──────────────────────────────────────────────────────

  test('list page has no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: BUG — full-row @select-item routes to getModuleRoute('agent','view'); the
//     'agent' module/route does not exist. Verify & fix (list.vue:352-358).
// QA: Search criteria applied → list filtered to matching endpoints
// QA: Bulk selection → BulkActions toolbar appears; bulk operation succeeds
// QA: Export drawer → file generated with selected columns and downloaded
// QA: Download (Excel/CSV) → correct file format lands in browser downloads
// QA: Column selector → preference persists across reload
// QA: Auto-refresh → list refetches when the countdown reaches zero
// QA: Sorting per column → server-side order matches client display
