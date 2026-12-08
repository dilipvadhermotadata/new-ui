import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, LIST_API } from './business-hours.fixture'
import { BusinessHoursListPage } from './BusinessHoursListPage'

/**
 * BUSINESS HOURS — LIST PAGE TESTS (Dev Owned)
 *
 * Accuracy: real source-derived selectors. The list has NO search box, so no
 *           search tests. Create link is license-gated → test.skip when absent.
 *
 * List API: GET /bizHour (page-load).
 */
test.describe('Business Hours — List Page (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
    await new BusinessHoursListPage(page).waitForControls()
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('list table container is visible', async ({ page }) => {
    const listPage = new BusinessHoursListPage(page)
    await expect(listPage.table).toBeVisible()
  })

  // ── API Integration ───────────────────────────────────────────────────────

  test('page-load list API (GET /bizHour) fires and returns 200', async ({ page }) => {
    const responsePromise = page.waitForResponse(
      (resp) =>
        resp.url().includes(LIST_API) &&
        resp.request().method() === 'GET',
      { timeout: 20000 }
    ).catch(() => null)

    await navigateTo(page)
    const response = await responsePromise
    expect(response, 'List GET API did not fire').not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  // ── Navigation ────────────────────────────────────────────────────────────

  test('create button is visible and navigates to the create form', async ({ page }) => {
    const listPage = new BusinessHoursListPage(page)
    const visible = await listPage.createLink.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Create button not visible — requires customBusinessHour license')
    await expect(listPage.createLink).toContainText(/business hours/i)
    await listPage.createLink.click()
    await page.waitForLoadState('domcontentloaded')
    await expect(page).toHaveURL(/\/admin\/business-hours\/create/)
  })

  test('clicking a row navigates to the edit/detail surface', async ({ page }) => {
    const listPage = new BusinessHoursListPage(page)
    const rowCount = await listPage.getRowCount()
    test.skip(rowCount === 0, 'No business-hours rows — create records to enable navigation test')
    await listPage.clickFirstRow()
    // Edit URL carries a single id param: /admin/business-hours/<id>.
    await expect(page).toHaveURL(/\/admin\/business-hours\/\d+/)
  })

  // ── Data state ──────────────────────────────────────────────────────────────

  test('row count matches the rendered name links', async ({ page }) => {
    const listPage = new BusinessHoursListPage(page)
    const rowCount = await listPage.getRowCount()
    test.skip(rowCount === 0, 'No business-hours rows in this environment')
    const linkCount = await listPage.rowLinks.count()
    expect(linkCount).toBe(rowCount)
  })

  test('page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Working-hour type column shows "24x7" vs "Custom" correctly per record
// QA: Timezone column renders the saved timezone for each record
// QA: Toggle enable switch → record enabled/disabled state persists
// QA: Delete a profile → confirmation dialog + removed from list
// QA: canDelete=false rows hide the delete button
