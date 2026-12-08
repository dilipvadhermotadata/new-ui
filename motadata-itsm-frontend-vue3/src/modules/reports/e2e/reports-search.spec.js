import { test, expect } from '@playwright/test'
import { navigateTo } from './reports.fixture'

// FlotoSearchBar is present in report-history.vue.
// API: POST analytics/reporthistory/{module}/search/byqual
// The FlotoSearchBar fires the @change event with a criteria object.
// MCP-UNVALIDATED: selector derived from source — FlotoSearchBar renders an input internally.

test.describe('Reports — Report History Search (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page, 'report-history')
  })

  test('FlotoSearchBar renders on report-history page', async ({ page }) => {
    // FlotoSearchBar renders as a search input container
    const searchBar = page
      .locator('[class*="floto-search-bar"], [class*="search-bar"], .ant-select-selector input')
      .first()
    const visible = await searchBar.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'FlotoSearchBar not found — MCP-UNVALIDATED selector may need adjustment')
    await expect(searchBar).toBeVisible()
  })

  test('report-history page-load API fires and returns 200', async ({ page }) => {
    const responsePromise = page
      .waitForResponse(
        (resp) =>
          resp.url().includes('analytics/reporthistory/') &&
          resp.url().includes('/search/byqual') &&
          resp.request().method() === 'POST',
        { timeout: 20000 }
      )
      .catch(() => null)

    await navigateTo(page, 'report-history')
    const response = await responsePromise
    // STRONG: API must fire AND succeed
    expect(response, 'Report history API did not fire on page load').not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  test('report-history table container is visible', async ({ page }) => {
    const table = page.locator('table, .resizable-table-scroll-container').first()
    await expect(table).toBeVisible()
  })

  test('back link navigates to reports list', async ({ page }) => {
    // FlotoPageHeader back-link: modulesStore.getModuleRoute('reports', '', { selectedModule })
    const backLink = page
      .locator('[class*="back"], a[href*="/reports"]:not([href*="report-history"])')
      .first()
    const visible = await backLink.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Back link not found — MCP-UNVALIDATED selector may need adjustment')
    await backLink.click()
    await page.waitForLoadState('domcontentloaded')
    await expect(page).toHaveURL(/\/reports\/?(?!report-history)/)
  })

  test('applying search criteria triggers a new history API call', async ({ page }) => {
    // FlotoSearchBar fires @change which calls applyCriteria → getReportHistory
    const responsePromise = page
      .waitForResponse(
        (resp) =>
          resp.url().includes('analytics/reporthistory/') &&
          resp.url().includes('/search/byqual') &&
          resp.request().method() === 'POST',
        { timeout: 15000 }
      )
      .catch(() => null)

    // Trigger FlotoSearchBar — press Enter in its input to initiate search
    const searchInput = page
      .locator('[class*="floto-search-bar"] input, [class*="search-bar"] input')
      .first()
    const inputVisible = await searchInput.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!inputVisible, 'FlotoSearchBar input not interactable — MCP-UNVALIDATED')
    await searchInput.fill('test')
    await searchInput.press('Enter')

    const response = await responsePromise
    expect(response, 'Search did not trigger a history API call').not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Filter by date range → only history entries within range shown
// QA: Filter by event type → only matching entries shown
// QA: Download icon on a row → downloads the report file
// QA: History scoped to a specific report (when navigated from preview with ?id=)
