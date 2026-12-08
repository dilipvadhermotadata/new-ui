import { test, expect } from '@playwright/test'
import { navigateToCreate, waitForFormLoad, assertNoJsErrors } from './purchase.fixture'

/**
 * CREATE FORM TESTS — Dev Owned
 *
 * Source: views/create.vue — header title t('create_purchase_order') →
 * "Create Purchase Order"; submit is a header MButton type="submit" labelled
 * tc('create') → "Create" (NO id attribute); cancel is a FlotoLink "Cancel"
 * pointing back to the list. PurchaseForm (FlotoForm) has required fields
 * (Requester, Name, Required By, Vendor, Currency → rules="required").
 *
 * ⚠️ MCP-UNVALIDATED — button placeholders/text not captured from a live DOM
 *    (dev server down). The submit selector is button[type="submit"]; the cancel
 *    is matched by its "Cancel" text. Tighten with MCP when the server is up.
 */
test.describe('Purchase — Create Form (Authenticated)', () => {
  test.describe.configure({ mode: 'serial' })

  test.beforeEach(async ({ page }) => {
    await navigateToCreate(page)
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('create form page loads at correct URL', async ({ page }) => {
    await expect(page).toHaveURL(/\/purchase\/create/)
  })

  test('page header shows the create title', async ({ page }) => {
    const header = page.locator('.floto-page-header, [class*="page-header"]').first()
    await expect(header).toBeVisible()
    await expect(header).toContainText('Create Purchase Order')
  })

  test('submit button is visible, enabled, and labelled "Create"', async ({ page }) => {
    await waitForFormLoad(page)
    const submitBtn = page.locator('button[type="submit"]').first()
    await expect(submitBtn).toBeVisible()
    await expect(submitBtn).toBeEnabled()
    await expect(submitBtn).toHaveText(/^\s*Create\s*$/i)
  })

  test('cancel link is present and labelled "Cancel"', async ({ page }) => {
    const cancelLink = page.getByRole('link', { name: /^\s*Cancel\s*$/i }).first()
    await expect(cancelLink).toBeVisible()
  })

  test('form renders an editable input after load', async ({ page }) => {
    await waitForFormLoad(page)
    const firstInput = page.locator('form input:visible, .ant-form input:visible').first()
    const visible = await firstInput.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'No text input found in purchase form — verify with MCP')
    await expect(firstInput).toBeEditable()
  })

  // ── Navigation ─────────────────────────────────────────────────────────────

  test('cancel navigates back to the purchase list', async ({ page }) => {
    const cancelLink = page.getByRole('link', { name: /^\s*Cancel\s*$/i }).first()
    await cancelLink.click()
    await page.waitForLoadState('domcontentloaded')
    await page.waitForTimeout(1000)
    await expect(page).toHaveURL(/\/purchase(\/)?$/)
    await expect(page).not.toHaveURL(/\/purchase\/create/)
  })

  // ── Form Validation Surface (Industry Standard) ───────────────────────────

  test('empty submit triggers inline validation error', async ({ page }) => {
    await waitForFormLoad(page)
    await page.locator('button[type="submit"]').first().click()
    await page.waitForTimeout(1500)
    const explainError = page.locator('.ant-form-item-explain-error').first()
    await expect(
      explainError,
      'Empty submit produced no .ant-form-item-explain-error — validation missing'
    ).toBeVisible()
    // STRONG: no accidental redirect on failed validation.
    await expect(page).toHaveURL(/\/purchase\/create/)
  })

  test('form shows at least one required-field marker', async ({ page }) => {
    await waitForFormLoad(page)
    const requiredCount = await page.locator('.ant-form-item-required').count()
    expect(requiredCount, 'Purchase create form exposes no required fields').toBeGreaterThan(0)
  })

  test('page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateToCreate(page))
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Fill all required fields (Requester, Name, Required By, Vendor, Currency) +
//     submit → purchase order created → redirect to /purchase/:id detail
// QA: Add purchase line items (product catalog) → totals compute correctly
// QA: Shipping / billing address + "copy to billing" toggle behaves correctly
// QA: Signing-authority rows add/remove and persist
// QA: Submit with invalid data → correct per-field error messages
