import { test, expect } from '@playwright/test'
import {
  navigateTo,
  assertNoJsErrors,
  SCHEDULE_LIST_PATH,
  SCHEDULE_CREATE_PATH,
  SCHEDULE_LIST_API,
} from './user-survey.fixture'

/**
 * USER SURVEY — SCHEDULE SUB-CRUD TESTS (Dev Owned)
 *
 * The nested schedule-survey routes: a list (schedule-survey) and a create form
 * (create-schedule-survey). Source-derived selectors:
 *   #create-schedule-survey-btn  (list → navigates to the create route)
 *   #create-update-btn / #cancel-btn  (create form page-header actions)
 *
 * Schedule list API: POST /user_survey_schedule/search/byqual.
 */
test.describe('User Survey — Schedule List (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page, SCHEDULE_LIST_PATH)
  })

  test('schedule list page renders content', async ({ page }) => {
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('schedule list page-load API fires and returns 200', async ({ page }) => {
    const responsePromise = page.waitForResponse(
      (resp) => resp.url().includes(SCHEDULE_LIST_API) && resp.request().method() === 'POST',
      { timeout: 20000 }
    ).catch(() => null)

    await navigateTo(page, SCHEDULE_LIST_PATH)
    const response = await responsePromise
    expect(response, 'Schedule list API did not fire').not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  test('"Create Schedule Survey" button navigates to the create form', async ({ page }) => {
    const createBtn = page.locator('#create-schedule-survey-btn').first()
    const visible = await createBtn.isVisible({ timeout: 8000 }).catch(() => false)
    test.skip(!visible, 'Create-schedule button not visible — may require license/permission')
    await expect(createBtn).toContainText(/schedule survey/i)
    await createBtn.click()
    await page.waitForLoadState('domcontentloaded')
    await expect(page).toHaveURL(/\/admin\/user-survey\/create-schedule-survey/)
  })

  test('schedule list has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page, SCHEDULE_LIST_PATH))
  })
})

test.describe('User Survey — Schedule Create Form (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page, SCHEDULE_CREATE_PATH)
  })

  test('create form shows submit + cancel actions', async ({ page }) => {
    await expect(page.locator('#create-update-btn').first()).toBeVisible()
    await expect(page.locator('#cancel-btn').first()).toBeVisible()
    // Submit is labelled "Create".
    await expect(page.locator('#create-update-btn').first()).toContainText(/create/i)
  })

  test('empty submit triggers inline validation error', async ({ page }) => {
    await page.locator('#create-update-btn').first().click()
    await page.waitForTimeout(1500)
    const explainError = page.locator('.ant-form-item-explain-error').first()
    await expect(
      explainError,
      'Empty submit produced no .ant-form-item-explain-error — validation is missing',
    ).toBeVisible()
    // No accidental navigation away from the create form.
    await expect(page).toHaveURL(/\/admin\/user-survey\/create-schedule-survey/)
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Fill schedule form + submit → lands on the form designer (schedule-survey-form/:id)
// QA: Recurrence config (flotoSchedule) runs and generates surveys on cadence
// QA: Edit schedule → changes persist
// QA: Form designer — add/edit/reorder survey questions
