import { test, expect } from '@playwright/test'
import { navigateTo, waitForFormLoad, assertNoJsErrors } from './sla.fixture'

/**
 * SLA — CREATE FORM TESTS (Dev Owned)
 *
 * Accuracy: source-derived selectors —
 *   #sla-name-input            (FlotoFormItem, required: required|short_text)
 *   #create-update-sla-btn     (submit; label t('create') → "Create")
 *   #cancel-btn                (FlotoLink → back to list)
 * test.skip for config-gated fields, NOT if-guards.
 */
test.describe('SLA — Create Form (Authenticated)', () => {
  // Each test re-navigates in beforeEach and shares no state, so run in parallel
  // — a single failure must not cascade-skip the rest of the form coverage.

  test.beforeEach(async ({ page }) => {
    await navigateTo(page, 'create')
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('create form page loads at correct URL', async ({ page }) => {
    await expect(page).toHaveURL(/\/admin\/sla\/create/)
  })

  test('page header shows the create title', async ({ page }) => {
    await waitForFormLoad(page)
    const header = page.locator('.floto-page-header, [class*="page-header"]').first()
    await expect(header).toBeVisible()
    // Composed title t('value_sla', { value: t('create') }) → "Create SLA".
    await expect(header).toContainText(/SLA/i)
  })

  test('required name field is visible and editable after form loads', async ({ page }) => {
    await waitForFormLoad(page)
    // #sla-name-input is the FlotoFormItem wrapper — the editable element is the
    // nested <input>. Target it directly (the same selector the edit spec uses).
    const nameInput = page.locator('#sla-name-input input').first()
    await expect(nameInput).toBeVisible()
    await expect(nameInput).toBeEditable()
  })

  test('submit button is visible, enabled, and correctly labelled', async ({ page }) => {
    await waitForFormLoad(page)
    const submitBtn = page.locator('#create-update-sla-btn').first()
    await expect(submitBtn).toBeVisible()
    await expect(submitBtn).toBeEnabled()
    await expect(submitBtn).toContainText(/create/i)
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
    await expect(page).toHaveURL(/\/admin\/sla\/?$/)
  })

  // ── Form Validation Surface (Industry Standard) ───────────────────────────

  test('primary required field (SLA Name) is marked as required', async ({ page }) => {
    await waitForFormLoad(page)
    // FlotoFormItem with rules="required|short_text" renders an AntD required
    // marker. Accept either the `.ant-form-item-required` class or a "*" marker.
    const requiredMarker = page.locator('#sla-name-input .ant-form-item-required, .ant-form-item-required').first()
    const markerVisible = await requiredMarker.isVisible({ timeout: 3000 }).catch(() => false)
    const itemHtml = await page.locator('#sla-name-input').first().evaluate((el) => el.outerHTML).catch(() => '')
    const hasMarker = markerVisible || itemHtml.includes('ant-form-item-required') || itemHtml.includes('*')
    expect(hasMarker, 'SLA Name field has no required marker').toBeTruthy()
  })

  test('empty submit triggers inline validation error', async ({ page }) => {
    await waitForFormLoad(page)
    await page.locator('#create-update-sla-btn').first().click()
    await page.waitForTimeout(1500)
    const explainError = page.locator('.ant-form-item-explain-error').first()
    await expect(
      explainError,
      'Empty submit produced no .ant-form-item-explain-error — validation is missing',
    ).toBeVisible()
    // No accidental redirect — must still be on /create.
    await expect(page).toHaveURL(/\/admin\/sla\/create/)
  })

  test('page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page, 'create'))
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Fill name + qualifications + times + submit → SLA created → appears in list
// QA: SLA-and-OLA vs UC type → correct field set shows/hides
// QA: Calendar vs business hours → business-hour picker required when UC+business
// QA: Escalation / penalty / OLA config rows → values persist after save
// QA: Duplicate (clone) flow → name pre-filled with "Copy of <name>"
