import { test, expect } from '@playwright/test'
import { navigateTo } from './support-portal.fixture'

/**
 * SELF-SERVICE FORMS (GAP-FILL) — Dev Owned
 * Form validation surface for the two public self-service password forms.
 * MCP-confirmed (live browser_snapshot):
 *   reset-password:        textbox "Password", "Confirm Password", Submit/Cancel
 *   question-answer-portal: textbox "Answer" (required *), Verify/Cancel
 */
test.describe('Support Portal (gaps) — Reset Password form (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page, 'reset-password')
  })

  test('password and confirm-password fields render and are editable', async ({ page }) => {
    const password = page.getByRole('textbox', { name: 'Password', exact: true }).first()
    const confirm = page.getByRole('textbox', { name: 'Confirm Password', exact: true }).first()
    await expect(password).toBeVisible()
    await expect(password).toBeEditable()
    await expect(confirm).toBeVisible()
  })

  test('Submit and Cancel buttons are present', async ({ page }) => {
    await expect(page.getByRole('button', { name: /^Submit$/i }).first()).toBeVisible()
    await expect(page.getByRole('button', { name: /^Cancel$/i }).first()).toBeVisible()
  })

  test('empty submit surfaces an inline validation error', async ({ page }) => {
    await page.getByRole('button', { name: /^Submit$/i }).first().click()
    await page.waitForTimeout(1500)
    // STRONG: AntD-specific class — refuses to pass on blank-page bugs.
    await expect(
      page.locator('.ant-form-item-explain-error').first(),
      'Empty reset-password submit produced no inline validation error',
    ).toBeVisible()
    // STRONG: stays on the form — no accidental navigation.
    await expect(page).toHaveURL(/\/support-portal\/reset-password/)
  })
})

test.describe('Support Portal (gaps) — Question/Answer form (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page, 'question-answer-portal')
  })

  test('Answer field is required and editable', async ({ page }) => {
    const answer = page.getByRole('textbox', { name: 'Answer', exact: true }).first()
    await expect(answer).toBeVisible()
    await expect(answer).toBeEditable()
    // MCP-confirmed: a required asterisk marks the Answer field
    await expect(
      page.locator('.ant-form-item-required').first(),
      'No required (*) marker found on the Q/A form',
    ).toBeVisible()
  })

  test('Verify and Cancel buttons are present', async ({ page }) => {
    await expect(page.getByRole('button', { name: /^Verify$/i }).first()).toBeVisible()
    await expect(page.getByRole('button', { name: /^Cancel$/i }).first()).toBeVisible()
  })

  test('empty Verify surfaces an inline validation error', async ({ page }) => {
    await page.getByRole('button', { name: /^Verify$/i }).first().click()
    await page.waitForTimeout(1500)
    await expect(
      page.locator('.ant-form-item-explain-error').first(),
      'Empty Verify produced no inline validation error',
    ).toBeVisible()
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: reset-password mismatch → "passwords must match" error
// QA: reset-password valid → password updated + redirect
// QA: Q/A correct answers → account unlocked / reset flow continues
