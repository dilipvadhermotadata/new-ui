import { test, expect } from '@playwright/test'
import {
  REGISTER_URL,
  TIMEZONE_API,
  navigateToRegister,
  waitForRegisterForm,
  assertNoJsErrors,
} from './tenant-registration.fixture'

/**
 * REGISTRATION FORM TESTS — Dev Owned (Guest / public form)
 *
 * The `/register` page is a single self-service form (no list, no detail).
 * Dev verifies structural presence + the form-validation surface + the
 * page-load API at the URL/API level only. Actual tenant creation, duplicate
 * handling, and password-policy correctness are QA territory.
 *
 * Accuracy notes:
 *   • Submit/label/placeholder text is MCP-captured exact text — never guessed.
 *   • This form uses vee-validate floating-label inputs; AntD's
 *     `.ant-form-item-required` asterisk is NOT rendered (MCP-verified), so we
 *     assert the validation surface via `.ant-form-item-explain-error` on empty
 *     submit instead of an asterisk marker.
 */
test.describe('Tenant Registration — Registration Form (Guest)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateToRegister(page)
  })

  // ── Happy Path ──────────────────────────────────────────────────────────────

  test('registration form loads at /register', async ({ page }) => {
    await expect(page).toHaveURL(/\/register$/)
  })

  test('page heading shows the Register title', async ({ page }) => {
    await waitForRegisterForm(page)
    const heading = page.getByRole('heading', { name: 'Register' }).first()
    await expect(heading).toBeVisible()
    await expect(heading).toContainText('Register')
  })

  test('all required fields render with their expected placeholders', async ({
    page,
  }) => {
    await waitForRegisterForm(page)
    // MCP-captured: each FlotoFormItem wrapper id holds one input with this placeholder.
    const fields = [
      { id: '#name', placeholder: 'Name' },
      { id: '#email', placeholder: 'Email' },
      { id: '#password', placeholder: 'Password' },
      { id: '#confirm-password', placeholder: 'Confirm Password' },
      { id: '#contact-no', placeholder: 'Contact No.' },
      { id: '#company-name', placeholder: 'Company Name' },
    ]
    for (const field of fields) {
      const input = page.locator(field.id).locator('input').first()
      await expect(input).toBeVisible()
      await expect(input).toBeEditable()
      await expect(input).toHaveAttribute('placeholder', field.placeholder)
    }
  })

  test('timezone picker is present', async ({ page }) => {
    await waitForRegisterForm(page)
    // STRONG: the timezone picker wrapper renders a value control.
    const tzInput = page.locator('#time-zone-picker').locator('input').first()
    await expect(tzInput).toBeVisible()
  })

  test('submit button is visible, enabled, and labelled "Register"', async ({
    page,
  }) => {
    await waitForRegisterForm(page)
    const submitBtn = page.locator('#register-btn')
    await expect(submitBtn).toBeVisible()
    await expect(submitBtn).toBeEnabled()
    await expect(submitBtn).toContainText('Register')
  })

  // ── Form Validation Surface (Industry Standard) ─────────────────────────────

  test('empty submit triggers inline validation errors and stays on /register', async ({
    page,
  }) => {
    await waitForRegisterForm(page)
    await page.locator('#register-btn').click()
    await page.waitForTimeout(1500)
    // STRONG: AntD-specific class — refuses to pass on blank-page bugs.
    const explainError = page.locator('.ant-form-item-explain-error').first()
    await expect(
      explainError,
      'Empty submit produced no .ant-form-item-explain-error — validation is missing'
    ).toBeVisible()
    // STRONG: the first error is the required Name field message.
    await expect(explainError).toContainText('required')
    // STRONG: URL must still be /register — no accidental navigation on invalid submit.
    await expect(page).toHaveURL(/\/register$/)
  })

  // ── API Integration ─────────────────────────────────────────────────────────

  test('page-load timezone API fires and returns 200', async ({ page }) => {
    const responsePromise = page
      .waitForResponse(
        (resp) =>
          resp.url().includes(TIMEZONE_API) &&
          resp.request().method() === 'GET',
        { timeout: 20000 }
      )
      .catch(() => null)

    await page.goto(REGISTER_URL, { waitUntil: 'domcontentloaded' })
    const response = await responsePromise
    // STRONG: API must fire AND succeed — pins the timezone-picker backend contract.
    expect(response, 'Timezone page-load API did not fire').not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  test('registration form has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateToRegister(page))
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Fill all fields with valid data + submit → POST /public/register succeeds → success state
// QA: Duplicate email / company name → correct server error surfaced in MAlert
// QA: Password < 8 chars or confirm-mismatch → correct per-field validation messages
// QA: Timezone defaults to the browser-guessed zone when present in options
// QA: "Click Here to start using application" link points to the correct /login
