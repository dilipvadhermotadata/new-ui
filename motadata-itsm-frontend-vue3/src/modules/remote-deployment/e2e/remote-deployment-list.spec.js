import { test, expect } from '@playwright/test'
import {
  navigateTo,
  assertNoJsErrors,
  SEARCH_API,
  CONFIG_TYPE,
} from './remote-deployment.fixture'
import { RemoteDeploymentListPage } from './RemoteDeploymentListPage'

/**
 * LIST PAGE TESTS — Dev Owned
 *
 * Accuracy:
 *   - URL pinned with toHaveURL
 *   - API integration: POST /remotedeployment/search/byqual must fire + 200
 *   - Navigation: Create button → /remote-deployment/<configType>/create
 *   - Navigation: row click → /remote-deployment/<configType>/:id
 *   - Use test.skip for env-dependent state (empty list)
 */
test.describe('Remote Deployment — List Page (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('list page lands on /remote-deployment/<configType>', async ({
    page,
  }) => {
    await expect(page).toHaveURL(
      new RegExp(`/remote-deployment/${CONFIG_TYPE}/?$`)
    )
  })

  test('page header is visible', async ({ page }) => {
    const listPage = new RemoteDeploymentListPage(page)
    await expect(listPage.pageHeader).toBeVisible()
  })

  test('search bar is present and accepts input', async ({ page }) => {
    const listPage = new RemoteDeploymentListPage(page)
    await expect(listPage.searchInput).toBeVisible()
    await expect(listPage.searchInput).toBeEnabled()
    // STRONG: verify it actually accepts input.
    await listPage.searchInput.fill('test')
    await expect(listPage.searchInput).toHaveValue('test')
    await listPage.searchInput.clear()
  })

  test('saved-search selector (FlotoSearchSelector) is visible', async ({
    page,
  }) => {
    const listPage = new RemoteDeploymentListPage(page)
    // list.vue:25 renders FlotoSearchSelector in the title-append slot.
    await expect(listPage.searchSelector).toBeVisible()
  })

  test('Create button is visible and enabled', async ({ page }) => {
    const listPage = new RemoteDeploymentListPage(page)
    await expect(listPage.createBtn).toBeVisible()
    await expect(listPage.createBtn).toBeEnabled()
  })

  test('list container renders either data rows or "No Data Found"', async ({
    page,
  }) => {
    const listPage = new RemoteDeploymentListPage(page)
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
      'POST /remotedeployment/search/byqual did not fire'
    ).not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  test('page-load search request includes the configType query param', async ({
    page,
  }) => {
    const requestPromise = page.waitForRequest(
      (req) =>
        req.url().includes(SEARCH_API) && req.method() === 'POST',
      { timeout: 20000 }
    )
    await navigateTo(page)
    const request = await requestPromise
    // STRONG: the API helper appends `configType=patch` for
    // patch_remote_deployment (remote-deployment-api.js:14-19, 33).
    expect(request.url()).toContain('configType=patch')
  })

  // ── Navigation ────────────────────────────────────────────────────────────

  test('Create button navigates to /remote-deployment/<configType>/create', async ({
    page,
  }) => {
    const listPage = new RemoteDeploymentListPage(page)
    await listPage.clickCreate()
    await expect(page).toHaveURL(
      new RegExp(`/remote-deployment/${CONFIG_TYPE}/create$`)
    )
  })

  test('clicking a list row navigates to /remote-deployment/<configType>/:id', async ({
    page,
  }) => {
    const listPage = new RemoteDeploymentListPage(page)
    // Wait for either rows or the empty state.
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
      'No remote-deployment records in this environment — create one to enable this test'
    )
    await listPage.clickFirstRow()
    // STRONG: numeric id appended to the configType path.
    await expect(page).toHaveURL(
      new RegExp(`/remote-deployment/${CONFIG_TYPE}/\\d+`)
    )
  })

  // ── Console hygiene ──────────────────────────────────────────────────────

  test('list page has no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Search criteria applied → list filtered to matching deployments
// QA: Saved search dropdown → switching pin loads a different filtered set
// QA: Bulk selection → BulkActions toolbar appears with archive/update options
// QA: Bulk archive → POST succeeds, rows removed from list
// QA: Bulk update → status field updates across selected rows
// QA: Column selector → preference persists across reload
// QA: Sorting per column → server-side order matches client display
// QA: Pagination — page 2 shows next records when there are >page-size deployments
