import { test, expect } from '@playwright/test'
import { openCreateDrawer, assertNoJsErrors, navigateTo } from './business-service.fixture'

/**
 * BUSINESS SERVICE — INLINE CREATE FORM TESTS (Dev Owned)
 *
 * There is NO /create route. Create happens in an inline FlotoDrawerForm opened
 * by the "Create Business Service" button. These tests cover the Form
 * Validation Surface for that inline drawer.
 *
 * Source-derived selectors:
 *   #name-input        (FlotoFormItem, required: required|short_text)
 *   #description-input (FlotoFormItem textarea)
 *   #create-update-btn (submit; label "Create" in create mode)
 *   #cancel-btn        (closes the drawer)
 */
test.describe('Business Service — Inline Create Form (Authenticated)', () => {

  test('create button opens the drawer with the form', async ({ page }) => {
    await openCreateDrawer(page)
    await expect(page.locator('#name-input input').first()).toBeVisible()
    await expect(page.locator('#create-update-btn')).toBeVisible()
  })

  test('drawer header shows the create title', async ({ page }) => {
    await openCreateDrawer(page)
    // form-header slot maps to the drawer title → "Create Service".
    const title = page.locator('.ant-drawer-title, .ant-drawer h5').first()
    await expect(title).toBeVisible()
    await expect(title).toContainText(/service/i)
  })

  test('required name field is visible and editable', async ({ page }) => {
    await openCreateDrawer(page)
    const nameInput = page.locator('#name-input input').first()
    await expect(nameInput).toBeVisible()
    await expect(nameInput).toBeEditable()
  })

  test('submit button is visible, enabled, and correctly labelled', async ({ page }) => {
    await openCreateDrawer(page)
    const submitBtn = page.locator('#create-update-btn').first()
    await expect(submitBtn).toBeVisible()
    await expect(submitBtn).toBeEnabled()
    await expect(submitBtn).toContainText(/create/i)
  })

  test('cancel button is present and closes the drawer', async ({ page }) => {
    await openCreateDrawer(page)
    const cancelBtn = page.locator('#cancel-btn').first()
    await expect(cancelBtn).toBeVisible()
    await cancelBtn.click()
    await page.waitForTimeout(1000)
    // STRONG: the form's name field is gone once the drawer closes.
    await expect(page.locator('#name-input input').first()).toBeHidden()
  })

  // ── Form Validation Surface (Industry Standard) ───────────────────────────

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
    await page.locator('#create-update-btn').first().click()
    await page.waitForTimeout(1500)
    const explainError = page.locator('.ant-form-item-explain-error').first()
    await expect(
      explainError,
      'Empty submit produced no .ant-form-item-explain-error — validation is missing',
    ).toBeVisible()
    // The drawer must stay open (no accidental close/submit).
    await expect(page.locator('#name-input input').first()).toBeVisible()
  })

  test('page has no JavaScript errors when opening the create drawer', async ({ page }) => {
    await assertNoJsErrors(page, async () => {
      await openCreateDrawer(page)
    })
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Fill name + description + submit → service created → appears in list
// QA: Submit with invalid/short name → correct error message
// QA: Description length / special chars validation
// QA: Edit existing service → fields pre-filled → update persists
