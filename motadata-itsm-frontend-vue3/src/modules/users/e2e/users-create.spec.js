import { test, expect } from '@playwright/test'
import { navigateToCreate, assertNoJsErrors } from './users.fixture'

/**
 * USERS — CREATE FORM (Dev Owned)
 * Happy Path + Form Validation Surface + Navigation.
 *
 * Create + edit share UserForm (a dynamic FormConsumer). Tests target the
 * technician type. Captured live (technician create mode):
 *   header           "Add Technician"  (FlotoPageHeader → .page-header)
 *   submit  #add-update-btn  "Add"      cancel  #cancel-btn  "Cancel"
 *   name    required "*", input placeholder "Name"  (dynamic — no stable id)
 *   error   .ant-form-item-explain-error
 */
const nameInput = (page) => page.locator('input[placeholder="Name"]').first()
const nameFormItem = (page) =>
  page.locator('.ant-form-item', { has: page.locator('input[placeholder="Name"]') }).first()

test.describe('Users — Create form (Authenticated)', () => {
  test('form renders header, submit and cancel controls', async ({ page }) => {
    await navigateToCreate(page, 'technician')
    await expect(page.locator('.page-header')).toContainText(/add technician/i)
    await expect(page.locator('#add-update-btn')).toBeVisible()
    await expect(page.locator('#add-update-btn')).toContainText(/add/i)
    await expect(page.locator('#cancel-btn')).toBeVisible()
  })

  test('required Name field is visible and editable', async ({ page }) => {
    await navigateToCreate(page, 'technician')
    await expect(nameInput(page)).toBeVisible()
    await expect(nameInput(page)).toBeEditable()
  })

  test('submit button is enabled on load', async ({ page }) => {
    await navigateToCreate(page, 'technician')
    await expect(page.locator('#add-update-btn')).toBeEnabled()
  })

  // ── Form Validation Surface (Industry Standard) ───────────────────────────

  test('Name field is marked as required', async ({ page }) => {
    await navigateToCreate(page, 'technician')
    const itemHtml = await nameFormItem(page)
      .evaluate((el) => el.outerHTML)
      .catch(() => '')
    const markerVisible = await nameFormItem(page)
      .locator('.ant-form-item-required')
      .first()
      .isVisible({ timeout: 3000 })
      .catch(() => false)
    const hasMarker =
      markerVisible || itemHtml.includes('ant-form-item-required') || itemHtml.includes('*')
    expect(hasMarker, 'Name field has no required marker').toBeTruthy()
  })

  test('submitting an empty form surfaces an inline validation error', async ({ page }) => {
    await navigateToCreate(page, 'technician')
    // Name is empty on a fresh create form — submitting must surface its error.
    await page.locator('#add-update-btn').click()
    await page.waitForTimeout(1500)
    const explainError = page.locator('.ant-form-item-explain-error').first()
    await expect(
      explainError,
      'Empty submit produced no .ant-form-item-explain-error — validation is missing'
    ).toBeVisible()
    // The form must stay on the create route (no accidental navigation).
    await expect(page).toHaveURL(/\/admin\/users\/technician\/create$/)
  })

  // ── Navigation ────────────────────────────────────────────────────────────

  test('Cancel returns to the type-scoped list', async ({ page }) => {
    await navigateToCreate(page, 'technician')
    await page.locator('#cancel-btn').click()
    await expect(page).toHaveURL(/\/admin\/users\/technician$/)
  })

  test('create form has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateToCreate(page, 'technician'))
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Fill required fields + submit → POST /<type>/user-management → user created
// QA: Email-format / duplicate-logon validations surface the correct errors
// QA: Scope = Custom → custom-scope picker appears and is required
// QA: License-type / role combinations enforced per backend rules
