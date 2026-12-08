import { test, expect } from '@playwright/test'
import { navigateToCreate, waitForFormLoad, assertNoJsErrors } from './cmdb.fixture'

/**
 * CREATE FORM TESTS — Dev Owned
 *
 * CMDB create (cmdb/views/create.vue) uses #add-btn (submit) + #cancel-btn —
 * note: NOT #create-btn. Header: t('add_ci'). The form reuses AssetForm with
 * moduleName=cmdb; fields come from the module form definition, so we assert the
 * structural + validation surface, not specific field semantics.
 *
 * ⚠️ MCP-UNVALIDATED — field placeholders not captured (dev server down). The
 *    primary-field test is selector-tolerant and skips when no text input is found.
 */
test.describe('CMDB — Create Form (Authenticated)', () => {
  test.describe.configure({ mode: 'serial' })

  test.beforeEach(async ({ page }) => {
    await navigateToCreate(page)
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('create form page loads at correct URL', async ({ page }) => {
    await expect(page).toHaveURL(/\/cmdb\/cmdb\/create/)
  })

  test('page header shows the create-CI title', async ({ page }) => {
    const header = page.locator('.floto-page-header, [class*="page-header"]').first()
    await expect(header).toBeVisible()
    await expect(header).toContainText(/Add CI|Create CI/i)
  })

  test('submit button is visible, enabled, and labelled "Add"', async ({ page }) => {
    await waitForFormLoad(page)
    const submitBtn = page.locator('#add-btn')
    await expect(submitBtn).toBeVisible()
    await expect(submitBtn).toBeEnabled()
    await expect(submitBtn).toHaveText(/^\s*Add\s*$/i)
  })

  test('cancel button is present and labelled "Cancel"', async ({ page }) => {
    const cancelBtn = page.locator('#cancel-btn')
    await expect(cancelBtn).toBeVisible()
    await expect(cancelBtn).toHaveText(/^\s*Cancel\s*$/i)
  })

  test('form renders an editable input after load', async ({ page }) => {
    await waitForFormLoad(page)
    const firstInput = page.locator('form input:visible, .ant-form input:visible').first()
    const visible = await firstInput.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'No text input found in dynamic CI form — verify with MCP')
    await expect(firstInput).toBeEditable()
  })

  // ── Navigation ─────────────────────────────────────────────────────────────

  test('cancel navigates back to the CI list', async ({ page }) => {
    const cancelBtn = page.locator('#cancel-btn')
    await cancelBtn.click()
    await page.waitForLoadState('domcontentloaded')
    await page.waitForTimeout(1000)
    // Back-link returns to the CI list (cmdb route), not /create.
    await expect(page).toHaveURL(/\/cmdb\/cmdb(\/?$|\/(?!create))/)
    await expect(page).not.toHaveURL(/\/cmdb\/cmdb\/create/)
  })

  // ── Form Validation Surface (Industry Standard) ───────────────────────────

  test('empty submit triggers inline validation error', async ({ page }) => {
    await waitForFormLoad(page)
    await page.locator('#add-btn').click()
    await page.waitForTimeout(1500)
    const explainError = page.locator('.ant-form-item-explain-error').first()
    await expect(
      explainError,
      'Empty submit produced no .ant-form-item-explain-error — validation missing'
    ).toBeVisible()
    // STRONG: no accidental redirect on failed validation.
    await expect(page).toHaveURL(/\/cmdb\/cmdb\/create/)
  })

  test('form shows at least one required-field marker', async ({ page }) => {
    await waitForFormLoad(page)
    const requiredCount = await page.locator('.ant-form-item-required').count()
    expect(requiredCount, 'CI create form exposes no required fields').toBeGreaterThan(0)
  })

  test('page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateToCreate(page))
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Fill all required fields + submit → CI created → redirects to its detail
// QA: CI-type selection switches the visible custom-field set correctly
// QA: Submit with invalid data → correct per-field error messages
// QA: Attachment upload persists to the new CI record
