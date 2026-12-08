import { test, expect } from '@playwright/test'
import { navigateTo, createButton, openCreateDrawer, assertNoJsErrors } from './user-survey.fixture'

/**
 * USER SURVEY — INLINE CREATE FORM TESTS (Dev Owned)
 *
 * Survey create happens in an inline FlotoCrudContainer drawer opened by
 * #create-user-survey-btn (license-gated: admin.user_survey_management). These
 * tests cover the Form Validation Surface for that inline form.
 *
 * Source-derived selectors (UserSurveyForm):
 *   #name-input             (FlotoFormItem, required: required|short_text)
 *   #survey-start-date-picker, #validity-days-input, #survey-audience-picker (required)
 *
 * Every test guards on the create button (skips when the license is absent).
 */
test.describe('User Survey — Inline Create Form (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
    const visible = await createButton(page).isVisible({ timeout: 8000 }).catch(() => false)
    test.skip(!visible, 'Create button not visible — requires admin.user_survey_management license')
  })

  test('create button opens the drawer with the form', async ({ page }) => {
    await openCreateDrawer(page)
    await expect(page.locator('#name-input input').first()).toBeVisible()
  })

  test('drawer header shows the create title', async ({ page }) => {
    await openCreateDrawer(page)
    const title = page.locator('.ant-drawer-title, .ant-drawer h5, [class*="page-header"]').first()
    await expect(title).toBeVisible()
    await expect(title).toContainText(/survey/i)
  })

  test('required name field is visible and editable', async ({ page }) => {
    await openCreateDrawer(page)
    const nameInput = page.locator('#name-input input').first()
    await expect(nameInput).toBeVisible()
    await expect(nameInput).toBeEditable()
  })

  test('primary required field (Name) is marked as required', async ({ page }) => {
    await openCreateDrawer(page)
    const itemHtml = await page.locator('#name-input').first().evaluate((el) => el.outerHTML).catch(() => '')
    const markerVisible = await page
      .locator('#name-input .ant-form-item-required, .ant-drawer .ant-form-item-required')
      .first()
      .isVisible({ timeout: 3000 })
      .catch(() => false)
    const hasMarker = markerVisible || itemHtml.includes('ant-form-item-required') || itemHtml.includes('*')
    expect(hasMarker, 'Name field has no required marker').toBeTruthy()
  })

  test('empty submit triggers inline validation error', async ({ page }) => {
    await openCreateDrawer(page)
    // The drawer's submit is the "Create" button inside the form-actions.
    const submitBtn = page.getByRole('button', { name: /^\s*create\s*$/i }).first()
    await submitBtn.click()
    await page.waitForTimeout(1500)
    const explainError = page.locator('.ant-form-item-explain-error').first()
    await expect(
      explainError,
      'Empty submit produced no .ant-form-item-explain-error — validation is missing',
    ).toBeVisible()
    // The form's name field must still be visible (no accidental close/submit).
    await expect(page.locator('#name-input input').first()).toBeVisible()
  })

  test('cancel closes the drawer', async ({ page }) => {
    await openCreateDrawer(page)
    const cancelBtn = page.getByRole('button', { name: /^\s*cancel\s*$/i }).first()
    await cancelBtn.click()
    await page.waitForTimeout(1000)
    await expect(page.locator('#name-input input').first()).toBeHidden()
  })

  test('page has no JavaScript errors when opening the create drawer', async ({ page }) => {
    await assertNoJsErrors(page, async () => {
      await openCreateDrawer(page)
    })
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Fill name + start date + validity + audience + submit → survey created
// QA: Audience validation → totalAudience updates as requester group changes
// QA: Exclude technicians checkbox affects audience count
// QA: Service catalog / owner / department / location pickers persist
