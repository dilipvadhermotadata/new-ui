import { test, expect } from '@playwright/test'
import { openAddPopover, assertNoJsErrors } from './status.fixture'

/**
 * STATUS — INLINE ADD-STATUS FORM TESTS (Dev Owned)
 *
 * There is NO /create route. Add happens in an inline MPopover StatusForm
 * (overlay `.form-overlay`) opened by the "Add Status" trigger. These tests
 * cover the Form Validation Surface for that inline popover form.
 *
 * Source-derived selectors:
 *   #name-input  (FlotoFormItem, required: required|short_text)
 *   #save-btn    (submit; label "Save")
 *   #cancel-btn  (closes the popover)
 */
test.describe('Status — Inline Add Form (Authenticated)', () => {

  test('add trigger opens the popover with the form', async ({ page }) => {
    await openAddPopover(page)
    await expect(page.locator('#name-input input').first()).toBeVisible()
    await expect(page.locator('#save-btn').first()).toBeVisible()
  })

  test('required name field is visible and editable', async ({ page }) => {
    await openAddPopover(page)
    const nameInput = page.locator('#name-input input').first()
    await expect(nameInput).toBeVisible()
    await expect(nameInput).toBeEditable()
  })

  test('save button is visible, enabled, and correctly labelled', async ({ page }) => {
    await openAddPopover(page)
    const saveBtn = page.locator('#save-btn').first()
    await expect(saveBtn).toBeVisible()
    await expect(saveBtn).toBeEnabled()
    await expect(saveBtn).toContainText(/save/i)
  })

  test('cancel button is present and closes the popover', async ({ page }) => {
    await openAddPopover(page)
    const cancelBtn = page.locator('#cancel-btn').first()
    await expect(cancelBtn).toBeVisible()
    await cancelBtn.click()
    await page.waitForTimeout(1000)
    // STRONG: the form's name field is gone once the popover closes.
    await expect(page.locator('#name-input input').first()).toBeHidden()
  })

  // ── Form Validation Surface (Industry Standard) ───────────────────────────

  test('primary required field (Name) is marked as required', async ({ page }) => {
    await openAddPopover(page)
    const itemHtml = await page.locator('#name-input').first().evaluate((el) => el.outerHTML).catch(() => '')
    const markerVisible = await page
      .locator('#name-input .ant-form-item-required, .form-overlay .ant-form-item-required')
      .first()
      .isVisible({ timeout: 3000 })
      .catch(() => false)
    const hasMarker = markerVisible || itemHtml.includes('ant-form-item-required') || itemHtml.includes('*')
    expect(hasMarker, 'Name field has no required marker').toBeTruthy()
  })

  test('empty submit triggers inline validation error', async ({ page }) => {
    await openAddPopover(page)
    await page.locator('#save-btn').first().click()
    await page.waitForTimeout(1500)
    const explainError = page.locator('.ant-form-item-explain-error').first()
    await expect(
      explainError,
      'Empty submit produced no .ant-form-item-explain-error — validation is missing',
    ).toBeVisible()
    // The popover form must stay open (no accidental close/submit).
    await expect(page.locator('#name-input input').first()).toBeVisible()
  })

  test('page has no JavaScript errors when opening the add popover', async ({ page }) => {
    await assertNoJsErrors(page, async () => {
      await openAddPopover(page)
    })
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Fill name (+ support-portal name for request) + color + save → status created
// QA: Duplicate status name → correct validation error
// QA: Support-portal-name field is required only for the request module
// QA: Edit existing status → popover pre-filled → update persists
