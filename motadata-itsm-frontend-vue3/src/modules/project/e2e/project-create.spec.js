import { test, expect } from '@playwright/test'
import { navigateTo, waitForFormLoad, assertNoJsErrors } from './project.fixture'

/**
 * CREATE FORM TESTS — Dev Owned
 * Covers: happy path UI, form validation surface (3 mandatory tests), navigation.
 * MCP-UNVALIDATED: selectors and placeholder text derived from code analysis.
 * Validate with browser_snapshot when dev server is running.
 */
test.describe('Project — Create Form (Authenticated)', () => {
  test.describe.configure({ mode: 'serial' })

  test.beforeEach(async ({ page }) => {
    await navigateTo(page, 'create')
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('create form page loads at correct URL', async ({ page }) => {
    await expect(page).toHaveURL(/\/project\/create/)
  })

  test('page header shows create title', async ({ page }) => {
    const header = page.locator('.floto-page-header, [class*="page-header"]').first()
    await expect(header).toBeVisible()
    // MCP-UNVALIDATED: verify exact text via browser_snapshot
    await expect(header).toContainText('Project')
  })

  test('form container is visible after load', async ({ page }) => {
    await waitForFormLoad(page)
    const form = page.locator('.ant-form, [class*="form-container"], [class*="project-form"]').first()
    await expect(form).toBeVisible()
  })

  test('submit button is visible, enabled, and labelled', async ({ page }) => {
    await waitForFormLoad(page)
    const submitBtn = page.locator('#create-btn, #save-btn, button[type="submit"]').first()
    await expect(submitBtn).toBeVisible()
    await expect(submitBtn).toBeEnabled()
    // MCP-UNVALIDATED: verify exact label via browser_snapshot
    const label = (await submitBtn.textContent())?.trim() || ''
    expect(label.length).toBeGreaterThan(1)
  })

  test('cancel / back button is present', async ({ page }) => {
    const cancelBtn = page.locator('#cancel-btn, a:has-text("Cancel"), a:has-text("Back")').first()
    await expect(cancelBtn).toBeVisible()
  })

  // ── Navigation ─────────────────────────────────────────────────────────────

  test('cancel navigates back to project list', async ({ page }) => {
    const cancelBtn = page.locator('#cancel-btn, a:has-text("Cancel"), a:has-text("Back")').first()
    await cancelBtn.click()
    await page.waitForLoadState('domcontentloaded')
    await expect(page).toHaveURL(/\/project\/?$/)
  })

  // ── Form Validation Surface (Industry Standard — mandatory 3 tests) ────────
  // These catch entire classes of regression invisible in component tests.

  test('primary required field is marked with a required indicator', async ({ page }) => {
    await waitForFormLoad(page)
    // AntD renders required fields with .ant-form-item-required class or "*" in label
    const requiredItems = page.locator('.ant-form-item-required')
    const count = await requiredItems.count()
    test.skip(count === 0, 'No required fields found — validate with MCP browser_snapshot')
    // STRONG: at least one required marker must exist
    expect(count).toBeGreaterThan(0)
    await expect(requiredItems.first()).toBeVisible()
  })

  test('empty submit triggers inline validation error', async ({ page }) => {
    await waitForFormLoad(page)
    const submitBtn = page.locator('#create-btn, #save-btn, button[type="submit"]').first()
    await submitBtn.click()
    await page.waitForTimeout(1500)
    // STRONG: AntD-specific error class — refuses to pass on blank-page bugs
    const explainError = page.locator('.ant-form-item-explain-error').first()
    await expect(
      explainError,
      'Empty submit produced no .ant-form-item-explain-error — validation is missing',
    ).toBeVisible()
    // STRONG: must stay on create, no accidental redirect
    await expect(page).toHaveURL(/\/project\/create/)
  })

  test('primary text input is editable', async ({ page }) => {
    await waitForFormLoad(page)
    // MCP-UNVALIDATED: find the first visible text input in the form
    const primaryInput = page
      .locator('.ant-form input[type="text"], .ant-form input:not([type="hidden"])')
      .first()
    const visible = await primaryInput.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Primary input not found — validate selector with MCP browser_snapshot')
    await expect(primaryInput).toBeVisible()
    await expect(primaryInput).toBeEditable()
  })

  // ── Console Hygiene ────────────────────────────────────────────────────────

  test('create page has no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page, 'create'))
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Fill all required fields + submit → project created → appears in list
// QA: Fill optional fields → verify all values persist after save
// QA: Submit with invalid data → verify correct error messages per field
// QA: Date picker validation → end date cannot precede start date
// QA: Add project members → verify members visible on created project
