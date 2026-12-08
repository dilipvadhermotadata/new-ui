import { test, expect } from '@playwright/test'
import {
  navigateTo,
  assertNoJsErrors,
  SEARCH_API,
  skipIfGated,
} from './registry-template.fixture'
import { RegistryTemplateListPage } from './RegistryTemplateListPage'

/**
 * LIST PAGE TESTS — Dev Owned
 *
 * Accuracy:
 *   - URL pinned with toHaveURL
 *   - API integration: POST /deployment/registry/search/byqual must fire + 200
 *   - Navigation: Add button → /create; row name → /edit/:id
 *   - Search input present and editable (plain MInput, not FlotoSearchBar)
 *   - Use test.skip for env-dependent state (empty list)
 */
test.describe('Registry Template — List Page (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await skipIfGated(test, page)
    await navigateTo(page)
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('list page lands on /admin/registry-template', async ({ page }) => {
    await expect(page).toHaveURL(/\/admin\/registry-template\/?$/)
  })

  test('search box is present and accepts input', async ({ page }) => {
    const listPage = new RegistryTemplateListPage(page)
    await expect(listPage.searchInput).toBeVisible()
    await expect(listPage.searchInput).toBeEnabled()
    await listPage.searchInput.fill('test')
    await expect(listPage.searchInput).toHaveValue('test')
    await listPage.searchInput.clear()
  })

  test('Add Registry Template button is visible and enabled', async ({
    page,
  }) => {
    const listPage = new RegistryTemplateListPage(page)
    await expect(listPage.addBtn).toBeVisible()
    await expect(listPage.addBtn).toBeEnabled()
  })

  test('list container renders either data rows or "No Data Found"', async ({
    page,
  }) => {
    const listPage = new RegistryTemplateListPage(page)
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
      'POST /deployment/registry/search/byqual did not fire'
    ).not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  // ── Navigation ────────────────────────────────────────────────────────────

  test('Add button navigates to /admin/registry-template/create', async ({
    page,
  }) => {
    const listPage = new RegistryTemplateListPage(page)
    await listPage.clickAdd()
    await expect(page).toHaveURL(/\/admin\/registry-template\/create$/)
  })

  test('clicking a row name navigates to the edit form', async ({ page }) => {
    const listPage = new RegistryTemplateListPage(page)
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
      'No registry templates in this environment — create one to enable this test'
    )
    await listPage.clickFirstRowName()
    // STRONG: numeric id in the edit URL.
    await expect(page).toHaveURL(
      /\/admin\/registry-template\/edit\/\d+/
    )
  })

  // ── Delete surface ────────────────────────────────────────────────────────

  test('delete button renders on a data row', async ({ page }) => {
    const listPage = new RegistryTemplateListPage(page)
    const rowCount = await listPage.getRowCount()
    test.skip(rowCount === 0, 'No registry templates to show a delete control')
    // FlotoDeleteBtn renders per row (list.vue:60). Its presence proves the
    // row action column rendered.
    await expect(listPage.firstDeleteBtn).toBeVisible()
  })

  // ── Console hygiene ──────────────────────────────────────────────────────

  test('list page has no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Search box filters the list to matching template names
// QA: Delete → confirmation dialog → POST/DELETE succeeds → row removed
// QA: canDelete=false hides the delete control for protected templates
// QA: Pagination — page 2 shows next records when there are >page-size templates
// QA: prepend-new-item — a freshly created template appears at the top
