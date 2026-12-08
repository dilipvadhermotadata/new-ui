import { test, expect } from '@playwright/test'
import { navigateToCreate, assertNoJsErrors } from './user-groups.fixture'

/**
 * USER GROUPS — CREATE FORM (Dev Owned)
 * Happy Path + Form Validation Surface + Navigation.
 *
 * Create + edit share UserGroupForm. Tests target the technician type (renders
 * immediately; the requester form additionally waits on a support-data call).
 * Captured live (technician create mode):
 *   header           "Create Technician Group"
 *   submit  #create-update-btn  "Create"      cancel  #cancel-btn  "Cancel"
 *   name    #name-input (required "*"), input placeholder "Name"
 *   desc    #description-input, placeholder "Description..."
 *   error   .ant-form-item-explain-error
 */
test.describe('User Groups — Create form (Authenticated)', () => {
  test('form renders header, submit and cancel controls', async ({ page }) => {
    await navigateToCreate(page, 'technician')
    await expect(page.locator('.page-header')).toContainText(/create technician group/i)
    await expect(page.locator('#create-update-btn')).toBeVisible()
    await expect(page.locator('#create-update-btn')).toContainText(/create/i)
    await expect(page.locator('#cancel-btn')).toBeVisible()
  })

  test('required Name field is visible and editable', async ({ page }) => {
    await navigateToCreate(page, 'technician')
    const nameInput = page.locator('#name-input input').first()
    await expect(nameInput).toBeVisible()
    await expect(nameInput).toBeEditable()
    await expect(nameInput).toHaveAttribute('placeholder', /name/i)
  })

  test('submit button is enabled on load', async ({ page }) => {
    await navigateToCreate(page, 'technician')
    await expect(page.locator('#create-update-btn')).toBeEnabled()
  })

  // ── Form Validation Surface (Industry Standard) ───────────────────────────

  test('Name field is marked as required', async ({ page }) => {
    await navigateToCreate(page, 'technician')
    const itemHtml = await page
      .locator('#name-input')
      .first()
      .evaluate((el) => el.outerHTML)
      .catch(() => '')
    const markerVisible = await page
      .locator('#name-input .ant-form-item-required')
      .first()
      .isVisible({ timeout: 3000 })
      .catch(() => false)
    const hasMarker =
      markerVisible || itemHtml.includes('ant-form-item-required') || itemHtml.includes('*')
    expect(hasMarker, 'Name field has no required marker').toBeTruthy()
  })

  test('submitting an empty form surfaces an inline validation error', async ({ page }) => {
    await navigateToCreate(page, 'technician')
    await page.locator('#create-update-btn').click()
    await page.waitForTimeout(1500)
    const explainError = page.locator('.ant-form-item-explain-error').first()
    await expect(
      explainError,
      'Empty submit produced no .ant-form-item-explain-error — validation is missing'
    ).toBeVisible()
    // The form must stay on the create route (no accidental navigation).
    await expect(page).toHaveURL(/\/admin\/user-groups\/technician\/create$/)
  })

  // ── Navigation ────────────────────────────────────────────────────────────

  test('Cancel returns to the type-scoped list', async ({ page }) => {
    await navigateToCreate(page, 'technician')
    await page.locator('#cancel-btn').click()
    await expect(page).toHaveURL(/\/admin\/user-groups\/technician$/)
  })

  test('create form has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateToCreate(page, 'technician'))
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Fill name + technicians + submit → POST /<type>/group → group created
// QA: Requester form → build qualifications → preview drawer lists matching users
// QA: Duplicate-name validation surfaces the correct backend error
// QA: Business-hours picker selection persists on save (technician)
