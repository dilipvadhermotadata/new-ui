import { test, expect } from '@playwright/test'
import { navigateTo, pageHeader, assertNoJsErrors } from './change-model.fixture'

/**
 * CREATE FORM TESTS — Dev Owned (change-model / Transition Model, type: change)
 *
 * Captured: header "Create Model", Back link → list, Create/Cancel buttons,
 *           required Name* and State Transition*, Module radio (Change preselected).
 * Read-only: never submits valid data — settings are never created.
 */
test.describe('Change Model — Create Form (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page, 'create')
  })

  test('create form loads at correct URL', async ({ page }) => {
    await expect(page).toHaveURL(/\/admin\/change-model\/change\/create/)
  })

  test('page header shows the create title', async ({ page }) => {
    await expect(pageHeader(page)).toContainText('Create Model')
  })

  test('Name field renders and is editable', async ({ page }) => {
    const nameInput = page.getByRole('textbox', { name: 'Name' }).first()
    await expect(nameInput).toBeVisible()
    await expect(nameInput).toBeEditable()
  })

  test('Create and Cancel buttons render', async ({ page }) => {
    await expect(page.getByRole('button', { name: 'Create', exact: true }).first()).toBeVisible()
    await expect(page.getByRole('button', { name: 'Cancel', exact: true }).first()).toBeVisible()
  })

  test('Module radio group defaults to Change', async ({ page }) => {
    // MCP-captured: the Change radio is checked on the change-type create form.
    const changeRadio = page.getByRole('radio', { name: 'Change' }).first()
    await expect(changeRadio).toBeChecked()
  })

  test('cancel navigates back to the list', async ({ page }) => {
    await page.getByRole('button', { name: 'Cancel', exact: true }).first().click()
    await page.waitForLoadState('domcontentloaded')
    await expect(page).toHaveURL(/\/admin\/change-model\/change\/?$/)
  })

  // ── Form Validation Surface ────────────────────────────────────────────────
  test('Name is marked required with an asterisk', async ({ page }) => {
    const label = page.getByText(/^Name\s*\*?$/).first()
    await expect(label).toBeVisible()
    const labelHtml = await label.evaluate((el) => el.parentElement?.outerHTML || el.outerHTML).catch(() => '')
    const labelText = (await label.textContent()) || ''
    const hasMarker =
      labelText.includes('*') || labelHtml.includes('*') ||
      labelHtml.includes('ant-form-item-required') || labelHtml.includes('required')
    expect(hasMarker, `Name label missing required marker: ${labelText}`).toBeTruthy()
  })

  test('empty submit surfaces inline validation errors and stays on /create', async ({ page }) => {
    await page.getByRole('button', { name: 'Create', exact: true }).first().click()
    await page.waitForTimeout(1500)
    const explainError = page.locator('.ant-form-item-explain-error').first()
    await expect(
      explainError,
      'Empty submit produced no .ant-form-item-explain-error — validation is missing'
    ).toBeVisible()
    await expect(page).toHaveURL(/\/admin\/change-model\/change\/create/)
  })

  test('page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page, 'create'))
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Fill Name + build a state transition + submit → model created → in list
// QA: State-transition builder add/remove/validation rules
