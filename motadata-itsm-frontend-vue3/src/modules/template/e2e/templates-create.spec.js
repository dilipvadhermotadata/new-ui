import { test, expect } from '@playwright/test'
import { navigateToCreate, assertNoJsErrors } from './templates.fixture'

/**
 * TEMPLATES — CREATE FORM (Dev Owned)
 * Happy Path + Form Validation Surface + Navigation.
 *
 * The create + edit views share TemplateForm. Captured live (create mode):
 *   header           "Create Request Template"
 *   submit  #create-btn  "Create"      cancel  #cancel-btn  "Cancel"
 *   name    #template-name (required "*"), input placeholder "Name"
 *   desc    #template-description, placeholder "Description..."
 *   error   .ant-form-item-explain-error
 */
test.describe('Templates — Create form (Authenticated)', () => {
  test('form renders header, submit and cancel controls', async ({ page }) => {
    await navigateToCreate(page)
    await expect(page.locator('.page-header')).toContainText(/create request template/i)
    await expect(page.locator('#create-btn')).toBeVisible()
    await expect(page.locator('#create-btn')).toContainText(/create/i)
    await expect(page.locator('#cancel-btn')).toBeVisible()
  })

  test('required Template Name field is visible and editable', async ({ page }) => {
    await navigateToCreate(page)
    const nameInput = page.locator('#template-name input').first()
    await expect(nameInput).toBeVisible()
    await expect(nameInput).toBeEditable()
    await expect(nameInput).toHaveAttribute('placeholder', /name/i)
  })

  test('submit button is enabled on load', async ({ page }) => {
    await navigateToCreate(page)
    await expect(page.locator('#create-btn')).toBeEnabled()
  })

  // ── Form Validation Surface (Industry Standard) ───────────────────────────

  test('Template Name is marked as required', async ({ page }) => {
    await navigateToCreate(page)
    const itemHtml = await page
      .locator('#template-name')
      .first()
      .evaluate((el) => el.outerHTML)
      .catch(() => '')
    const markerVisible = await page
      .locator('#template-name .ant-form-item-required')
      .first()
      .isVisible({ timeout: 3000 })
      .catch(() => false)
    const hasMarker =
      markerVisible || itemHtml.includes('ant-form-item-required') || itemHtml.includes('*')
    expect(hasMarker, 'Template Name field has no required marker').toBeTruthy()
  })

  test('submitting an empty form surfaces an inline validation error', async ({ page }) => {
    await navigateToCreate(page)
    await page.locator('#create-btn').click()
    await page.waitForTimeout(1500)
    const explainError = page.locator('.ant-form-item-explain-error').first()
    await expect(
      explainError,
      'Empty submit produced no .ant-form-item-explain-error — validation is missing'
    ).toBeVisible()
    // The form must stay on the create route (no accidental navigation).
    await expect(page).toHaveURL(/\/admin\/templates\/create/)
  })

  // ── Navigation ────────────────────────────────────────────────────────────

  test('Cancel returns to the type-scoped list', async ({ page }) => {
    await navigateToCreate(page)
    await page.locator('#cancel-btn').click()
    await expect(page).toHaveURL(/\/admin\/templates\?type=request/)
  })

  test('create form has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateToCreate(page))
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Fill name + fields + submit → POST /<type>/template → template created
// QA: Clone (cloningId) → form prefilled with "Copy of …" + source field values
// QA: Duplicate-name validation surfaces the correct backend error
// QA: Switching the in-form fields/tasks tab preserves entered data
