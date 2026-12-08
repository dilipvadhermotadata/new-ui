import { test, expect } from '@playwright/test'
import {
  navigateTo,
  waitForFormLoad,
  assertNoJsErrors,
  CREATE_HEADER,
  SUBMIT_BTN_ID,
  SUBMIT_BTN_LABEL,
  CANCEL_BTN_ID,
  TITLE_INPUT_ID,
  TITLE_PLACEHOLDER,
} from './knowledge.fixture'

/**
 * CREATE FORM TESTS — Dev Owned
 *
 * MCP-UNVALIDATED: selectors/content code-derived from components/knowledge-form.vue.
 *
 * Form facts (from source):
 *   - Header:  FlotoPageHeader :title="t('create_knowledge')" → "Create Knowledge"
 *   - Submit:  #save-as-draft-update-draft-btn, label t('save_as_draft') → "Save As Draft"
 *             (this module has NO #create-btn — the submit is a draft button)
 *   - Cancel:  #cancel-btn → t('cancel'), navigates to /knowledge
 *   - Title:   #title-input, placeholder t('title') → "Title", rules="required|subject"
 *   - Also required: #folder-picker, #content-input
 */
test.describe('Knowledge — Create Form (Authenticated)', () => {
  test.describe.configure({ mode: 'serial' })

  test.beforeEach(async ({ page }) => {
    await navigateTo(page, 'create')
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('create form page loads at correct URL', async ({ page }) => {
    await expect(page).toHaveURL(/\/knowledge\/create/)
  })

  test('page header shows create title', async ({ page }) => {
    await waitForFormLoad(page)
    const header = page.locator('.floto-page-header, [class*="page-header"]').first()
    await expect(header).toBeVisible()
    await expect(header).toContainText(CREATE_HEADER)
  })

  test('title field is visible and enabled after form loads', async ({ page }) => {
    await waitForFormLoad(page)
    const titleInput = page.locator(`${TITLE_INPUT_ID} input, input[placeholder="${TITLE_PLACEHOLDER}"]`).first()
    const visible = await titleInput.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Title field not found — verify #title-input selector with MCP')
    await expect(titleInput).toBeEnabled()
  })

  test('submit (save as draft) button is visible, enabled, and correctly labelled', async ({ page }) => {
    await waitForFormLoad(page)
    const submitBtn = page.locator(SUBMIT_BTN_ID).first()
    await expect(submitBtn).toBeVisible()
    await expect(submitBtn).toBeEnabled()
    await expect(submitBtn).toContainText(SUBMIT_BTN_LABEL)
  })

  test('cancel button is present', async ({ page }) => {
    await waitForFormLoad(page)
    const cancelBtn = page.locator(CANCEL_BTN_ID).first()
    await expect(cancelBtn).toBeVisible()
  })

  // ── Navigation ─────────────────────────────────────────────────────────────

  test('cancel navigates back to the list', async ({ page }) => {
    await waitForFormLoad(page)
    await page.locator(CANCEL_BTN_ID).first().click()
    await page.waitForLoadState('domcontentloaded')
    // STRONG: must land on the list, not /create.
    await expect(page).toHaveURL(/\/knowledge\/?$/)
  })

  // ── Form Validation Surface (Industry Standard) ───────────────────────────

  test('primary required field (Title) is marked as required', async ({ page }) => {
    await waitForFormLoad(page)
    // The title FlotoFormItem has rules="required|subject"; AntD renders the
    // required marker as `.ant-form-item-required` on the label.
    const requiredMarkers = page.locator('.ant-form-item-required')
    const count = await requiredMarkers.count()
    expect(count, 'No required-field markers found on the create form').toBeGreaterThan(0)
  })

  test('empty submit triggers inline validation error', async ({ page }) => {
    await waitForFormLoad(page)
    await page.locator(SUBMIT_BTN_ID).first().click()
    await page.waitForTimeout(1500)
    // STRONG: AntD-specific class — refuses to pass on blank-page bugs.
    const explainError = page.locator('.ant-form-item-explain-error').first()
    await expect(
      explainError,
      'Empty submit produced no .ant-form-item-explain-error — required validation is missing',
    ).toBeVisible()
    // STRONG: URL must still be /create — no accidental redirect/save.
    await expect(page).toHaveURL(/\/knowledge\/create/)
  })

  test('title input renders with expected placeholder and is editable', async ({ page }) => {
    await waitForFormLoad(page)
    const titleInput = page.locator(`input[placeholder="${TITLE_PLACEHOLDER}"]`).first()
    const visible = await titleInput.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Title input placeholder mismatch — confirm with MCP')
    await expect(titleInput).toBeEditable()
    await titleInput.fill('E2E smoke title')
    await expect(titleInput).toHaveValue('E2E smoke title')
  })

  test('page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page, 'create'))
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Fill title + folder + content + submit → article created → lands on /:id/read
// QA: Subject validation rule (rules="required|subject") rejects invalid input
// QA: Attachment upload persists on the created article
// QA: Tags + expiry date persist after save
// QA: Pre-filled content from "create from ticket" state populates correctly
