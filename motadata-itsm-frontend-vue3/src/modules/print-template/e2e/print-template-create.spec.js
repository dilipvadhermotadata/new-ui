import { test, expect } from '@playwright/test'
import {
  navigateTo,
  waitForFormLoad,
  assertNoJsErrors,
  CREATE_TITLE,
  NAME_PLACEHOLDER,
} from './print-template.fixture'

/**
 * CREATE FORM TESTS — Dev Owned
 *
 * Accuracy: MCP-captured labels drive toContainText. Validation surface is
 *           verified against the real AntD error class — confirmed live that an
 *           empty submit yields ".ant-form-item-explain-error" and stays on
 *           /create.
 */
test.describe('Print Template — Create Form (Authenticated)', () => {
  test.describe.configure({ mode: 'serial' })

  test.beforeEach(async ({ page }) => {
    await navigateTo(page, 'create')
  })

  // ── Happy Path ──────────────────────────────────────────────────────────────

  test('create form page loads at correct URL', async ({ page }) => {
    await expect(page).toHaveURL(/\/admin\/print-template\/create/)
  })

  test('page header shows create title', async ({ page }) => {
    await waitForFormLoad(page)
    await expect(page.getByText(CREATE_TITLE, { exact: true }).first()).toBeVisible()
  })

  test('primary required field is visible after form loads', async ({ page }) => {
    await waitForFormLoad(page)
    const nameInput = page.locator('#name-input input').first()
    await expect(nameInput).toBeVisible()
    await expect(nameInput).toBeEnabled()
    await expect(nameInput).toHaveAttribute('placeholder', NAME_PLACEHOLDER)
  })

  test('submit button is visible, enabled, and labelled "Create"', async ({ page }) => {
    await waitForFormLoad(page)
    const submitBtn = page.locator('#create-btn')
    await expect(submitBtn).toBeVisible()
    await expect(submitBtn).toBeEnabled()
    await expect(submitBtn).toContainText('Create')
  })

  test('cancel button is present', async ({ page }) => {
    const cancelBtn = page.locator('#cancel-btn')
    await expect(cancelBtn).toBeVisible()
    await expect(cancelBtn).toContainText('Cancel')
  })

  // ── Navigation ──────────────────────────────────────────────────────────────

  test('cancel navigates back to the list', async ({ page }) => {
    await waitForFormLoad(page)
    await page.locator('#cancel-btn').click()
    await page.waitForLoadState('domcontentloaded')
    await expect(page).toHaveURL(/\/admin\/print-template\?type=request/)
  })

  // ── Form Validation Surface (Industry Standard) ─────────────────────────────

  test('primary required field is marked with an asterisk', async ({ page }) => {
    await waitForFormLoad(page)
    // MCP-captured label text: "Template Name *"
    const requiredLabel = page.getByText('Template Name', { exact: false }).first()
    await expect(requiredLabel).toBeVisible()
    const labelHtml = await requiredLabel.evaluate((el) => el.outerHTML).catch(() => '')
    const labelText = (await requiredLabel.textContent()) || ''
    const hasMarker =
      labelText.includes('*') ||
      labelHtml.includes('ant-form-item-required') ||
      labelHtml.includes('required')
    expect(hasMarker, `Required label missing asterisk: ${labelText}`).toBeTruthy()
  })

  test('empty submit triggers inline validation error', async ({ page }) => {
    await waitForFormLoad(page)
    await page.locator('#create-btn').click()
    await page.waitForTimeout(1500)
    const explainError = page.locator('.ant-form-item-explain-error').first()
    await expect(
      explainError,
      'Empty submit produced no .ant-form-item-explain-error — validation is missing',
    ).toBeVisible()
    // STRONG: URL must still be /create — no accidental save/redirect.
    await expect(page).toHaveURL(/\/admin\/print-template\/create/)
  })

  test('primary input renders with expected placeholder and is editable', async ({ page }) => {
    await waitForFormLoad(page)
    const nameInput = page.locator(`input[placeholder="${NAME_PLACEHOLDER}"]`).first()
    await expect(nameInput).toBeVisible()
    await expect(nameInput).toBeEditable()
    await nameInput.fill('E2E Smoke Template')
    await expect(nameInput).toHaveValue('E2E Smoke Template')
  })

  test('page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page, 'create'))
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Fill name + print format + submit → template created → appears in list
// QA: Insert Placeholder → keyword token added at cursor in the rich editor
// QA: Print Format empty → "Print Format field is required" blocks submit
// QA: Asset / Asset Movement type → asset-type & movement pickers become required
// QA: Add Placeholder Configuration → row persists with the saved template
