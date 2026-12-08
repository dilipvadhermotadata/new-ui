import { test, expect } from '@playwright/test'
import { openCreateDrawer, assertNoJsErrors } from './response-template.fixture'

/**
 * RESPONSE TEMPLATE — INLINE CREATE FORM TESTS (Dev Owned)
 *
 * There is NO working /create route. Create happens in an inline FlotoDrawerForm
 * opened by the "Create Response Template" button. These tests cover the Form
 * Validation Surface for that inline drawer.
 *
 * Source-derived selectors:
 *   #name-input        (FlotoFormItem, required: required|short_text)
 *   #content-input     (FlotoRichEditor, content field — required)
 *   #create-update-btn (submit; label "Create" in create mode)
 *   #cancel-btn        (closes the drawer)
 */
test.describe('Response Template — Inline Create Form (Authenticated)', () => {

  test('create button opens the drawer with the form', async ({ page }) => {
    await openCreateDrawer(page)
    await expect(page.locator('#name-input input').first()).toBeVisible()
    await expect(page.locator('#create-update-btn')).toBeVisible()
  })

  test('drawer header shows the create title', async ({ page }) => {
    await openCreateDrawer(page)
    const title = page.locator('.ant-drawer-title, .ant-drawer h5').first()
    await expect(title).toBeVisible()
    await expect(title).toContainText(/response template/i)
  })

  test('required name field is visible and editable', async ({ page }) => {
    await openCreateDrawer(page)
    const nameInput = page.locator('#name-input input').first()
    await expect(nameInput).toBeVisible()
    await expect(nameInput).toBeEditable()
  })

  test('content rich-text editor is present', async ({ page }) => {
    await openCreateDrawer(page)
    await expect(page.locator('#content-input').first()).toBeVisible()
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
// QA: Fill name + content + submit → template created → appears in list
// QA: Insert keyword via KeywordSelector → keyword text added to content
// QA: Attach file → attachment saved with the template
// QA: Edit existing template → drawer pre-filled → update persists
// QA: Content-required validation → error when content empty
