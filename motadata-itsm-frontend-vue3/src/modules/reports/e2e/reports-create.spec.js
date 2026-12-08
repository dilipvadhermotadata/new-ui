import { test, expect } from '@playwright/test'
import { navigateTo, waitForFormLoad, assertNoJsErrors } from './reports.fixture'

// MCP-UNVALIDATED: selectors from report-form.vue and basic-details.vue.
// Form: FlotoPageHeader with title __t('create_report') → "Create Report"
// Name field: FlotoFormItem#name-input with label/placeholder t('name') → "Name", rules="required|subject"
// Module picker: FlotoFormItem#module-picker with label t('module') → "Module", rules="required"
// Submit: MButton#create-update-btn → t('create') → "Create"
// Cancel: FlotoLink#cancel-btn → t('cancel') → "Cancel"

test.describe('Reports — Create Form (Authenticated)', () => {
  test.describe.configure({ mode: 'serial' })

  test.beforeEach(async ({ page }) => {
    await navigateTo(page, 'create')
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('create form page loads at correct URL', async ({ page }) => {
    await expect(page).toHaveURL(/\/reports\/create/)
  })

  test('page header shows "Create Report"', async ({ page }) => {
    await waitForFormLoad(page)
    const header = page.locator('.floto-page-header, [class*="page-header"]').first()
    await expect(header).toBeVisible()
    // STRONG: __t('create_report') → "Create Report"
    await expect(header).toContainText(/Create/i)
    await expect(header).toContainText(/Report/i)
  })

  test('submit button is visible, enabled, and labelled "Create"', async ({ page }) => {
    await waitForFormLoad(page)
    // From report-form.vue: id="create-update-btn", text = t('create') for new reports
    const submitBtn = page.locator('#create-update-btn').first()
    await expect(submitBtn).toBeVisible()
    await expect(submitBtn).toBeEnabled()
    // STRONG: must say "Create" not a raw key
    await expect(submitBtn).toContainText(/Create/i)
  })

  test('cancel button is visible and labelled "Cancel"', async ({ page }) => {
    await waitForFormLoad(page)
    // From report-form.vue: id="cancel-btn", text = t('cancel')
    const cancelBtn = page.locator('#cancel-btn').first()
    await expect(cancelBtn).toBeVisible()
    await expect(cancelBtn).toContainText(/Cancel/i)
  })

  // ── Navigation ─────────────────────────────────────────────────────────────

  test('cancel button navigates back to reports list', async ({ page }) => {
    await waitForFormLoad(page)
    const cancelBtn = page.locator('#cancel-btn').first()
    await cancelBtn.click()
    await page.waitForLoadState('domcontentloaded')
    // STRONG: must land on /reports, not still on /create
    await expect(page).toHaveURL(/\/reports\/?$/)
  })

  // ── Form Validation Surface (Industry Standard) ───────────────────────────

  test('report name field is required and marked with asterisk', async ({ page }) => {
    await waitForFormLoad(page)
    // From basic-details.vue: FlotoFormItem#name-input with rules="required|subject"
    // AntD renders required items with .ant-form-item-required class
    const requiredItem = page
      .locator('#name-input')
      .locator('..')
      .locator('.ant-form-item-label label')
      .first()
    const labelHtml = await requiredItem.evaluate((el) => el?.outerHTML ?? '').catch(() => '')
    const labelText = await requiredItem.textContent().catch(() => '')
    const hasRequired =
      labelText?.includes('*') ||
      labelHtml.includes('ant-form-item-required') ||
      labelHtml.includes('required')
    expect(
      hasRequired,
      `Name field label is missing required asterisk. HTML: ${labelHtml}`
    ).toBeTruthy()
  })

  test('empty submit triggers inline validation error on required name field', async ({ page }) => {
    await waitForFormLoad(page)
    const submitBtn = page.locator('#create-update-btn').first()
    await submitBtn.click()
    await page.waitForTimeout(1500)
    // STRONG: AntD validation class — refuses to pass on blank-page regressions
    const explainError = page.locator('.ant-form-item-explain-error').first()
    await expect(
      explainError,
      'Empty submit produced no .ant-form-item-explain-error — form validation is missing'
    ).toBeVisible()
    // STRONG: URL must not change — still on /create
    await expect(page).toHaveURL(/\/reports\/create/)
  })

  test('report name input is visible and editable', async ({ page }) => {
    await waitForFormLoad(page)
    // From basic-details.vue: FlotoFormItem#name-input renders an input
    const nameInput = page.locator('#name-input input, input[placeholder="Name"]').first()
    await expect(nameInput).toBeVisible()
    await expect(nameInput).toBeEditable()
  })

  test('module selector is visible in the form', async ({ page }) => {
    await waitForFormLoad(page)
    // From basic-details.vue: FlotoFormItem#module-picker
    const modulePicker = page.locator('#module-picker').first()
    await expect(modulePicker).toBeVisible()
  })

  test('page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page, 'create'))
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Fill name + select module + submit → report created → redirects to preview
// QA: Select "Tabular" type → column selection panel appears
// QA: Select "Summary" type → grouped column options appear
// QA: Select "Matrix" type → matrix column selector appears
// QA: Add filters → qualification builder renders
// QA: Enable chart → chart config options appear
// QA: Template selection pre-fills report type and column configuration
// QA: Duplicate (cloningId) pre-fills all fields from source report
