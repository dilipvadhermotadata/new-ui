import { test, expect } from '@playwright/test'
import { navigateToCreate, waitForFormLoad, assertNoJsErrors } from './access-scope.fixture'

/**
 * CREATE FORM TESTS — Dev Owned
 *
 * Create uses #create-btn (submit, label "Create") + #cancel-btn. The form
 * (AccessScopeConfigurationForm) exposes #name-input (required), a module
 * selector, #description-input, and a view-access radio group. Header title is
 * t('value_custom_scope', { value: t('create') }) → "Create Custom Scope".
 *
 * ⚠️ MCP-UNVALIDATED — rendered header text and required-marker DOM not captured
 *    (dev server down). Text assertions are tolerant; tighten with MCP.
 */
test.describe('Custom Scope — Create Form (Authenticated)', () => {
  test.describe.configure({ mode: 'serial' })

  test.beforeEach(async ({ page }) => {
    await navigateToCreate(page)
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('create form loads at correct URL', async ({ page }) => {
    await expect(page).toHaveURL(/\/admin\/access-scope\/create/)
  })

  test('page header shows the create title', async ({ page }) => {
    const header = page.locator('.floto-page-header, [class*="page-header"]').first()
    await expect(header).toBeVisible()
    await expect(header).toContainText(/Custom Scope/i)
  })

  test('submit button is visible, enabled, and labelled "Create"', async ({ page }) => {
    await waitForFormLoad(page)
    const submitBtn = page.locator('#create-btn')
    await expect(submitBtn).toBeVisible()
    await expect(submitBtn).toBeEnabled()
    await expect(submitBtn).toHaveText(/^\s*Create\s*$/i)
  })

  test('cancel button is present and labelled "Cancel"', async ({ page }) => {
    const cancelBtn = page.locator('#cancel-btn')
    await expect(cancelBtn).toBeVisible()
    await expect(cancelBtn).toHaveText(/^\s*Cancel\s*$/i)
  })

  test('name field is rendered and editable', async ({ page }) => {
    await waitForFormLoad(page)
    const nameInput = page.locator('#name-input input, #name-input').locator('visible=true').first()
    await expect(nameInput).toBeVisible()
    await expect(nameInput).toBeEditable()
    await nameInput.fill('E2E scope smoke')
    await expect(nameInput).toHaveValue('E2E scope smoke')
  })

  // ── Navigation ──────────────────────────────────────────────────────────────

  test('cancel navigates back to the list', async ({ page }) => {
    const cancelBtn = page.locator('#cancel-btn')
    await cancelBtn.click()
    await page.waitForLoadState('domcontentloaded')
    await page.waitForTimeout(1000)
    await expect(page).toHaveURL(/\/admin\/access-scope(?!\/create)/)
    await expect(page).not.toHaveURL(/\/admin\/access-scope\/create/)
  })

  // ── Form Validation Surface ─────────────────────────────────────────────────

  test('empty submit triggers inline validation error', async ({ page }) => {
    await waitForFormLoad(page)
    await page.locator('#create-btn').click()
    await page.waitForTimeout(1500)
    const explainError = page.locator('.ant-form-item-explain-error').first()
    await expect(
      explainError,
      'Empty submit produced no .ant-form-item-explain-error — required-name validation missing'
    ).toBeVisible()
    // STRONG: failed validation must NOT redirect off the create form.
    await expect(page).toHaveURL(/\/admin\/access-scope\/create/)
  })

  test('form exposes at least one required-field marker', async ({ page }) => {
    await waitForFormLoad(page)
    const requiredCount = await page.locator('.ant-form-item-required').count()
    expect(requiredCount, 'Create form exposes no required fields').toBeGreaterThan(0)
  })

  test('page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateToCreate(page))
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Fill name + select module + submit → scope created → appears in list
// QA: Selecting the Asset module reveals the required Asset Type selector
// QA: View access "condition based" requires at least one qualification before submit
// QA: "Add update access" reveals the update-access radio + condition block
// QA: Switching module resets description / access config (resetFormData)
