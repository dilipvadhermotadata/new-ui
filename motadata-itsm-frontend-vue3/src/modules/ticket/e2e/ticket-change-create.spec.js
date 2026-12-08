import { test, expect } from '@playwright/test'
import { navigateTo, waitForFormLoad, assertNoJsErrors } from './ticket.fixture'

/**
 * CREATE FORM TESTS — Dev Owned (ticket type: change)
 *
 * Captured: header "Create Change", submit #create-btn "Create",
 *           cancel #cancel-btn "Cancel", required fields Subject*, Requester*,
 *           Start Date*, End Date*.
 */
const TYPE = 'change'

test.describe('Ticket Change — Create Form (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page, 'create', TYPE)
  })

  test('create form loads at correct URL', async ({ page }) => {
    await expect(page).toHaveURL(/\/t\/change\/create/)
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

  test('cancel navigates back to the list', async ({ page }) => {
    await page.locator('#cancel-btn').click()
    await page.waitForLoadState('domcontentloaded')
    await expect(page).toHaveURL(/\/t\/change\/?$/)
  })

  // ── Form Validation Surface ────────────────────────────────────────────────
  test('Subject is marked required with an asterisk', async ({ page }) => {
    await waitForFormLoad(page)
    const subjectLabel = page.getByText(/^Subject\s*\*?$/).first()
    await expect(subjectLabel).toBeVisible()
    const labelHtml = await subjectLabel.evaluate((el) => el.parentElement?.outerHTML || el.outerHTML).catch(() => '')
    const labelText = (await subjectLabel.textContent()) || ''
    const hasMarker =
      labelText.includes('*') || labelHtml.includes('*') ||
      labelHtml.includes('ant-form-item-required') || labelHtml.includes('required')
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
    await expect(page).toHaveURL(/\/t\/change\/create/)
  })

  test('page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, async () => {
      await navigateTo(page, 'create', TYPE)
      await waitForFormLoad(page)
    })
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Fill required fields (incl. Start/End Date) + submit → change created
// QA: Schedule conflict detection on overlapping change windows
