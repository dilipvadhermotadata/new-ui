import { test, expect } from '@playwright/test'
import { navigateTo, waitForFormLoad, assertNoJsErrors } from './business-hours.fixture'

/**
 * BUSINESS HOURS — CREATE FORM TESTS (Dev Owned)
 *
 * Accuracy: source-derived selectors —
 *   #name-input        (FlotoFormItem, required: required|short_text)
 *   #add-update-btn    (submit; label "Add Business Hours" on create)
 *   #cancel-btn        (FlotoLink → back to list)
 * Tests share no state → parallel (a failure must not cascade-skip the rest).
 */
test.describe('Business Hours — Create Form (Authenticated)', () => {

  test.beforeEach(async ({ page }) => {
    await navigateTo(page, 'create')
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('create form page loads at correct URL', async ({ page }) => {
    await expect(page).toHaveURL(/\/admin\/business-hours\/create/)
  })

  test('page header shows the create title', async ({ page }) => {
    await waitForFormLoad(page)
    const header = page.locator('.floto-page-header, [class*="page-header"]').first()
    await expect(header).toBeVisible()
    // Composed title t('value_business_hours', { value: t('add') }) → "Add Business Hours".
    await expect(header).toContainText(/business hours/i)
  })

  test('required name field is visible and editable after form loads', async ({ page }) => {
    await waitForFormLoad(page)
    // #name-input is the FlotoFormItem wrapper — target the nested <input>.
    const nameInput = page.locator('#name-input input').first()
    await expect(nameInput).toBeVisible()
    await expect(nameInput).toBeEditable()
  })

  test('submit button is visible, enabled, and correctly labelled', async ({ page }) => {
    await waitForFormLoad(page)
    const submitBtn = page.locator('#add-update-btn').first()
    await expect(submitBtn).toBeVisible()
    await expect(submitBtn).toBeEnabled()
    // Create-mode label contains "Business Hours" ("Add Business Hours").
    await expect(submitBtn).toContainText(/business hours/i)
  })

  test('cancel button is present', async ({ page }) => {
    await waitForFormLoad(page)
    const cancelBtn = page.locator('#cancel-btn').first()
    await expect(cancelBtn).toBeVisible()
  })

  // ── Navigation ─────────────────────────────────────────────────────────────

  test('cancel navigates back to the list', async ({ page }) => {
    await waitForFormLoad(page)
    await page.locator('#cancel-btn').first().click()
    await page.waitForLoadState('domcontentloaded')
    // Must land on the list, not /create.
    await expect(page).toHaveURL(/\/admin\/business-hours\/?$/)
  })

  // ── Form Validation Surface (Industry Standard) ───────────────────────────

  test('primary required field (Name) is marked as required', async ({ page }) => {
    await waitForFormLoad(page)
    const itemHtml = await page.locator('#name-input').first().evaluate((el) => el.outerHTML).catch(() => '')
    const markerVisible = await page
      .locator('#name-input .ant-form-item-required, .ant-form-item-required')
      .first()
      .isVisible({ timeout: 3000 })
      .catch(() => false)
    const hasMarker = markerVisible || itemHtml.includes('ant-form-item-required') || itemHtml.includes('*')
    expect(hasMarker, 'Name field has no required marker').toBeTruthy()
  })

  test('empty submit triggers inline validation error', async ({ page }) => {
    await waitForFormLoad(page)
    await page.locator('#add-update-btn').first().click()
    await page.waitForTimeout(1500)
    const explainError = page.locator('.ant-form-item-explain-error').first()
    await expect(
      explainError,
      'Empty submit produced no .ant-form-item-explain-error — validation is missing',
    ).toBeVisible()
    // No accidental redirect — must still be on /create.
    await expect(page).toHaveURL(/\/admin\/business-hours\/create/)
  })

  test('page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page, 'create'))
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Fill name + working hours + submit → profile created → appears in list
// QA: 24x7 vs Custom working-hour type → correct day/time rows show/hide
// QA: Add weekday time rows + excluded times → values persist after save
// QA: Yearly holidays → added holiday persists on the record
// QA: Timezone picker selection persists after save
