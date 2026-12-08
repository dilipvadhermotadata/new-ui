import { test, expect } from '@playwright/test'
import {
  navigateTo,
  assertNoJsErrors,
  PATCH_SEARCH_API,
} from './patch.fixture'
import { PatchListPage } from './PatchListPage'

/**
 * LIST PAGE TESTS — Dev Owned
 *
 * Accuracy:
 *   - URL pinned with toHaveURL
 *   - API integration: POST /patch/search/byqual must fire and return 200
 *   - Navigation: Create button click lands on /patch/create
 *   - Use test.skip for env-dependent state (empty patch list)
 */
test.describe('Patch — List Page (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('list page lands on /patch', async ({ page }) => {
    await expect(page).toHaveURL(/\/patch\/?$/)
  })

  test('page header is visible', async ({ page }) => {
    const listPage = new PatchListPage(page)
    await expect(listPage.pageHeader).toBeVisible()
  })

  test('search bar is present and accepts input', async ({ page }) => {
    const listPage = new PatchListPage(page)
    await expect(listPage.searchInput).toBeVisible()
    await expect(listPage.searchInput).toBeEnabled()
    // STRONG: verify it actually accepts input.
    await listPage.searchInput.fill('test')
    await expect(listPage.searchInput).toHaveValue('test')
    await listPage.searchInput.clear()
  })

  test('refresh button is visible in the toolbar', async ({ page }) => {
    const listPage = new PatchListPage(page)
    // #refresh-btn comes straight from list.vue:99.
    await expect(listPage.refreshBtn).toBeVisible()
  })

  test('Create Patch button is visible and enabled', async ({ page }) => {
    const listPage = new PatchListPage(page)
    await expect(listPage.createBtn).toBeVisible()
    await expect(listPage.createBtn).toBeEnabled()
  })

  test('list container renders either data rows or the "No Data Found" state', async ({
    page,
  }) => {
    const listPage = new PatchListPage(page)
    // STRONG: exactly one of the two valid states must settle within 15s.
    await expect
      .poll(
        async () => {
          const rowCount = await listPage.getRowCount()
          const noData = await listPage.hasNoData()
          return rowCount > 0 || noData
        },
        {
          message:
            'Expected either ≥1 data row or the "No Data Found" empty state to appear within 15s',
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
          resp.url().includes(PATCH_SEARCH_API) &&
          resp.request().method() === 'POST',
        { timeout: 20000 }
      )
      .catch(() => null)

    await navigateTo(page)
    const response = await responsePromise
    expect(response, 'POST /patch/search/byqual did not fire').not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  // ── Navigation ────────────────────────────────────────────────────────────

  test('Create Patch button navigates to /patch/create', async ({
    page,
  }) => {
    const listPage = new PatchListPage(page)
    await listPage.clickCreate()
    // STRONG: URL must land exactly on /patch/create.
    await expect(page).toHaveURL(/\/patch\/create$/)
  })

  test('clicking a list row navigates to /patch/:id', async ({
    page,
  }) => {
    const listPage = new PatchListPage(page)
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
      'No patches in this environment — sync patches to enable row-navigation test'
    )
    await listPage.clickFirstRow()
    // STRONG: numeric id must appear in URL.
    await expect(page).toHaveURL(/\/patch\/\d+/)
  })

  // ── Console hygiene ──────────────────────────────────────────────────────

  test('list page has no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Search criteria applied → list filtered to matching patches
// QA: Bulk approve from selection → POST /patch/bulkapproval succeeds, rows update
// QA: Bulk decline from selection → POST /patch/.../bulkdecline succeeds
// QA: Export drawer → CSV/Excel file generated and downloaded
// QA: Download All Patches toolbar → batch download starts and completes
// QA: Column selector → preference persists across reload
// QA: Sorting per column → server-side order matches client display
// QA: Pagination — page 2 shows next records when there are >page-size patches
