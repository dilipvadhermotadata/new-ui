import { test, expect } from '@playwright/test'
import {
  navigateTo,
  assertNoJsErrors,
  PACKAGES_SEARCH_API,
} from './packages.fixture'
import { PackagesListPage } from './PackagesListPage'

/**
 * LIST PAGE TESTS — Dev Owned
 *
 * Accuracy:
 *   - URL pinned with toHaveURL
 *   - API integration: POST search/byqual must fire and return 200
 *   - Navigation: create button click lands on /create
 *   - Use test.skip for env-dependent state (empty package list)
 */
test.describe('Packages — List Page (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('list page lands on /admin/packages', async ({ page }) => {
    await expect(page).toHaveURL(/\/admin\/packages\/?$/)
  })

  test('page header is visible', async ({ page }) => {
    const listPage = new PackagesListPage(page)
    await expect(listPage.pageHeader).toBeVisible()
  })

  test('search bar is present and accepts input', async ({ page }) => {
    const listPage = new PackagesListPage(page)
    await expect(listPage.searchInput).toBeVisible()
    await expect(listPage.searchInput).toBeEnabled()
    // STRONG: verify it actually accepts input
    await listPage.searchInput.fill('test')
    await expect(listPage.searchInput).toHaveValue('test')
    await listPage.searchInput.clear()
  })

  test('table column headers are visible with expected labels', async ({
    page,
  }) => {
    const listPage = new PackagesListPage(page)
    // STRONG: each column header must be present — proves table rendered
    // and i18n resolved correctly.
    await expect(listPage.colId).toBeVisible()
    await expect(listPage.colName).toBeVisible()
    await expect(listPage.colVersion).toBeVisible()
    await expect(listPage.colArchitecture).toBeVisible()
    await expect(listPage.colPackageType).toBeVisible()
    await expect(listPage.colVendor).toBeVisible()
    await expect(listPage.colOsPlatform).toBeVisible()
    await expect(listPage.colActions).toBeVisible()
  })

  test('list container renders either data rows or the "No Data Found" state', async ({
    page,
  }) => {
    const listPage = new PackagesListPage(page)
    // STRONG: exactly one of the two valid states must settle within 15s.
    // A page that shows neither (skeleton stuck, error, or blank) keeps polling
    // until timeout and fails loudly.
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
          resp.url().includes(PACKAGES_SEARCH_API) &&
          resp.request().method() === 'POST',
        { timeout: 20000 }
      )
      .catch(() => null)

    await navigateTo(page)
    const response = await responsePromise
    // STRONG: API must fire AND succeed.
    expect(response, 'POST /deployment/packages/search/byqual did not fire').not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  // ── Navigation ────────────────────────────────────────────────────────────

  test('Add Package button navigates to /admin/packages/create', async ({
    page,
  }) => {
    const listPage = new PackagesListPage(page)
    await expect(listPage.createBtn).toBeVisible()
    await expect(listPage.createBtn).toBeEnabled()
    await listPage.clickCreate()
    // STRONG: URL must land exactly on /create.
    await expect(page).toHaveURL(/\/admin\/packages\/create$/)
  })

  test('clicking a list row navigates to /admin/packages/:id', async ({
    page,
  }) => {
    const listPage = new PackagesListPage(page)
    // Wait for the list to settle into one of the two valid states before
    // counting — otherwise the test self-skips while rows are still loading.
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
      'No packages in this environment — create one to enable row-navigation test'
    )
    await listPage.clickFirstRow()
    // STRONG: ID must appear in URL.
    await expect(page).toHaveURL(/\/admin\/packages\/\d+/)
  })

  // ── Console hygiene ──────────────────────────────────────────────────────

  test('list page has no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Search-bar field selection → criteria applied → list filtered correctly
// QA: Delete from a row → confirmation dialog → row removed + count decreases
// QA: License gate — DEPLOYMENT module hidden when license absent
// QA: Sorting per column → server-side order matches client display
// QA: Pagination — page 2 shows next records when there are >page-size packages
