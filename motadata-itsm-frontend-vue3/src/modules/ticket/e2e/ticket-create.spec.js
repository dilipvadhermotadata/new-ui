import { test, expect } from '@playwright/test'
import { navigateTo, waitForFormLoad, assertNoJsErrors } from './ticket.fixture'

/**
 * CREATE FORM TESTS — Dev Owned (ticket type: request)
 *
 * Accuracy: MCP-captured labels in assertions; test.skip for config-dependent
 *           fields; the form is fully dynamic so we always waitForFormLoad first.
 * Captured: header "Create Incident", submit #create-btn "Create",
 *           cancel #cancel-btn "Cancel", required fields Subject* and Requester*.
 */
test.describe('Ticket Request — Create Form (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page, 'create')
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────
  test('create form loads at correct URL', async ({ page }) => {
    await expect(page).toHaveURL(/\/t\/request\/create/)
  })

  test('page header shows the create title', async ({ page }) => {
    const header = page.locator('.floto-page-header, [class*="page-header"]').first()
    await expect(header).toBeVisible()
    await expect(header).toContainText('Create')
  })

  test('Subject input renders after the dynamic form loads and is editable', async ({ page }) => {
    await waitForFormLoad(page)
    const subjectInput = page.locator('.ticket-form-container input[placeholder="Subject"]').first()
    await expect(subjectInput).toBeVisible()
    await expect(subjectInput).toBeEditable()
  })

  test('submit button is visible, enabled, and labelled "Create"', async ({ page }) => {
    await waitForFormLoad(page)
    const submitBtn = page.locator('#create-btn')
    await expect(submitBtn).toBeVisible()
    await expect(submitBtn).toBeEnabled()
    await expect(submitBtn).toHaveText(/^\s*Create\s*$/)
  })

  test('cancel button is present and labelled "Cancel"', async ({ page }) => {
    const cancelBtn = page.locator('#cancel-btn')
    await expect(cancelBtn).toBeVisible()
    await expect(cancelBtn).toHaveText(/^\s*Cancel\s*$/)
  })

  // ── Navigation ─────────────────────────────────────────────────────────────
  test('cancel navigates back to the list', async ({ page }) => {
    const cancelBtn = page.locator('#cancel-btn')
    await cancelBtn.click()
    await page.waitForLoadState('domcontentloaded')
    await expect(page).toHaveURL(/\/t\/request\/?$/)
  })

  // ── Form Validation Surface (Industry Standard) ───────────────────────────
  test('Subject is marked required with an asterisk', async ({ page }) => {
    await waitForFormLoad(page)
    const subjectLabel = page.getByText(/^Subject\s*\*?$/).first()
    await expect(subjectLabel).toBeVisible()
    const labelHtml = await subjectLabel.evaluate((el) => el.parentElement?.outerHTML || el.outerHTML).catch(() => '')
    const labelText = (await subjectLabel.textContent()) || ''
    const hasMarker =
      labelText.includes('*') ||
      labelHtml.includes('*') ||
      labelHtml.includes('ant-form-item-required') ||
      labelHtml.includes('required')
    expect(hasMarker, `Subject label missing required marker: ${labelText}`).toBeTruthy()
  })

  test('empty submit surfaces inline validation errors and stays on /create', async ({ page }) => {
    await waitForFormLoad(page)
    await page.locator('#create-btn').click()
    await page.waitForTimeout(1500)
    const explainError = page.locator('.ant-form-item-explain-error').first()
    await expect(
      explainError,
      'Empty submit produced no .ant-form-item-explain-error — validation is missing'
    ).toBeVisible()
    await expect(page).toHaveURL(/\/t\/request\/create/)
  })

  test('Requester required field is present', async ({ page }) => {
    await waitForFormLoad(page)
    const requesterInput = page.locator('.ticket-form-container input[placeholder="Requester"]').first()
    await expect(requesterInput).toBeVisible()
  })

  test('page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, async () => {
      await navigateTo(page, 'create')
      await waitForFormLoad(page)
    })
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Fill all required fields + submit → record created → appears in list
// QA: Fill optional fields → values persist after save
// QA: Submit with invalid data → correct per-field error messages
// QA: Template selection → fields pre-filled correctly
// QA: Attachment upload → file saved to record
