import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, SURVEY_LIST_API } from './user-survey.fixture'
import { UserSurveyListPage } from './UserSurveyListPage'

/**
 * USER SURVEY — LIST PAGE TESTS (Dev Owned)
 *
 * Accuracy: source-derived selectors. Create is an inline drawer (license-gated)
 *           — opening it is verified here; deeper form validation is in the
 *           create spec.
 *
 * List API: POST /user_survey/search/byqual.
 */
test.describe('User Survey — List Page (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
    await new UserSurveyListPage(page).waitForList()
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('page header shows the module title', async ({ page }) => {
    const listPage = new UserSurveyListPage(page)
    await expect(listPage.pageHeader).toBeVisible()
    await expect(listPage.pageHeader).toContainText(/survey/i)
  })

  test('search bar is present', async ({ page }) => {
    const listPage = new UserSurveyListPage(page)
    await expect(listPage.searchInput).toBeVisible()
  })

  test('list table container is visible', async ({ page }) => {
    const listPage = new UserSurveyListPage(page)
    await expect(listPage.table).toBeVisible()
  })

  // ── API Integration ───────────────────────────────────────────────────────

  test('page-load list API fires and returns 200', async ({ page }) => {
    const responsePromise = page.waitForResponse(
      (resp) => resp.url().includes(SURVEY_LIST_API) && resp.request().method() === 'POST',
      { timeout: 20000 }
    ).catch(() => null)

    await navigateTo(page)
    const response = await responsePromise
    expect(response, 'List search API did not fire').not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  test('refresh triggers a new list API call', async ({ page }) => {
    const listPage = new UserSurveyListPage(page)
    const visible = await listPage.refreshButton.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Refresh button not present')

    const responsePromise = page.waitForResponse(
      (resp) => resp.url().includes(SURVEY_LIST_API) && resp.request().method() === 'POST',
      { timeout: 15000 }
    ).catch(() => null)

    await listPage.refreshButton.click()
    const response = await responsePromise
    expect(response, 'Refresh did not trigger a list API call').not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  // ── Navigation ────────────────────────────────────────────────────────────

  test('create button opens the inline survey form drawer when licensed', async ({ page }) => {
    const listPage = new UserSurveyListPage(page)
    const visible = await listPage.createButton.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Create button not visible — requires admin.user_survey_management license')
    await listPage.createButton.click()
    await expect(page.locator('#name-input input').first()).toBeVisible()
  })

  test('clicking a row navigates to the survey detail page', async ({ page }) => {
    const listPage = new UserSurveyListPage(page)
    const rowCount = await listPage.getRowCount()
    test.skip(rowCount === 0, 'No surveys — create records to enable navigation test')
    await listPage.table.locator('tbody tr').first().click()
    await page.waitForLoadState('domcontentloaded')
    await expect(page).toHaveURL(/\/admin\/user-survey\/\d+/)
  })

  test('page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Search/filter surveys → only matching rows shown
// QA: Column selector → toggling columns updates the table
// QA: Create survey → submit → lands on detail and appears in list
// QA: Row action menu (launch/cancel/copy/archive) executes correctly
