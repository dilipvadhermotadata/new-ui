import { test, expect } from '@playwright/test'
import { openAddDrawer, assertNoJsErrors } from './category.fixture'

/**
 * CATEGORY — INLINE ADD-CATEGORY FORM TESTS (Dev Owned)
 *
 * There is NO /create route. Add/edit happens in an inline FlotoDrawerForm
 * (CategoryDrawer) opened by the "Add Category" link. These tests cover the
 * Form Validation Surface for that inline drawer.
 *
 * Source-derived selectors:
 *   #name-input       (FlotoFormItem, required: required|subject)
 *   #save-update-btn  (submit)
 *   #cancel-btn       (closes the drawer)
 */
test.describe('Category — Inline Add Form (Authenticated)', () => {

  test('add button opens the drawer with the form', async ({ page }) => {
    await openAddDrawer(page)
    await expect(page.locator('#name-input input').first()).toBeVisible()
    await expect(page.locator('#save-update-btn')).toBeVisible()
  })

  test('drawer header shows the add-category title', async ({ page }) => {
    await openAddDrawer(page)
    const title = page.locator('.ant-drawer-title, .ant-drawer h5').first()
    await expect(title).toBeVisible()
    await expect(title).toContainText(/add category/i)
  })

  test('required name field is visible and editable', async ({ page }) => {
    await openAddDrawer(page)
    const nameInput = page.locator('#name-input input').first()
    await expect(nameInput).toBeVisible()
    await expect(nameInput).toBeEditable()
  })

  test('save button is visible and enabled', async ({ page }) => {
    await openAddDrawer(page)
    const saveBtn = page.locator('#save-update-btn').first()
    await expect(saveBtn).toBeVisible()
    await expect(saveBtn).toBeEnabled()
  })

  test('cancel button is present and closes the drawer', async ({ page }) => {
    await openAddDrawer(page)
    const cancelBtn = page.locator('#cancel-btn').first()
    await expect(cancelBtn).toBeVisible()
    await cancelBtn.click()
    await page.waitForTimeout(1000)
    // STRONG: the form's name field is gone once the drawer closes.
    await expect(page.locator('#name-input input').first()).toBeHidden()
  })

  // ── Form Validation Surface (Industry Standard) ───────────────────────────

  test('primary required field (Name) is marked as required', async ({ page }) => {
    await openAddDrawer(page)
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
    await openAddDrawer(page)
    await page.locator('#save-update-btn').first().click()
    await page.waitForTimeout(1500)
    const explainError = page.locator('.ant-form-item-explain-error').first()
    await expect(
      explainError,
      'Empty submit produced no .ant-form-item-explain-error — validation is missing',
    ).toBeVisible()
    // The drawer must stay open (no accidental close/submit).
    await expect(page.locator('#name-input input').first()).toBeVisible()
  })

  test('page has no JavaScript errors when opening the add drawer', async ({ page }) => {
    await assertNoJsErrors(page, async () => {
      await openAddDrawer(page)
    })
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Fill name + color + submit → category created → appears in the tree
// QA: Add sub-category → drawer shows "Add Sub Category of <parent>" → nests
// QA: Edit category → drawer pre-filled → update persists
// QA: Duplicate name validation → correct error
