import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, SMS_SEARCH_API, SMS_CONFIG_API } from './event-notifications.fixture'

/**
 * SMS SURFACE — Dev Owned
 * Covers the two SMS-specific tabs of the hub plus sms-edit resilience.
 * MCP-confirmed (live browser_snapshot):
 *   SMS Notification tab: search input[placeholder="Search"], module tabs
 *     (Request/Problem/Change/Release), EMPTY list (no SMS records seeded),
 *     API POST /{module}/smsNotification/search/byqual
 *   SMS Gateway Configuration tab: "Enable SMS" switch, "API URL" (required *),
 *     "Request Type" GET/POST radios, "Secure API" checkbox, "Update" button,
 *     API GET /api/smsconfig
 *   sms-edit route: /admin/event-notifications/sms/:moduleName/:id
 *
 * NOTE: SMS Notification list is empty in this environment, so we assert the
 * search/tabs/API surface only — never row counts.
 */
test.describe('Event Notifications — SMS Notification tab (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
  })

  test('SMS Notification tab reveals a search input that accepts text', async ({ page }) => {
    await page.getByRole('tab', { name: 'SMS Notification' }).first().click()
    await page.waitForTimeout(1200)
    const searchInput = page.locator('input[placeholder="Search"]').first()
    await expect(searchInput).toBeVisible()
    await searchInput.fill('reminder')
    await expect(searchInput).toHaveValue('reminder')
    await searchInput.clear()
  })

  test('SMS Notification tab renders module tabs (Request, Problem, Change)', async ({ page }) => {
    await page.getByRole('tab', { name: 'SMS Notification' }).first().click()
    await page.waitForTimeout(1200)
    await expect(page.getByRole('tab', { name: /^Request$/i }).first()).toBeVisible()
    await expect(page.getByRole('tab', { name: /^Problem$/i }).first()).toBeVisible()
    await expect(page.getByRole('tab', { name: /^Change$/i }).first()).toBeVisible()
  })

  test('opening the SMS Notification tab fires the search API and returns 200', async ({ page }) => {
    const responsePromise = page.waitForResponse(
      (resp) => resp.url().includes(SMS_SEARCH_API) && resp.request().method() === 'POST',
      { timeout: 20000 }
    ).catch(() => null)
    await page.getByRole('tab', { name: 'SMS Notification' }).first().click()
    const response = await responsePromise
    expect(response, 'smsNotification search API did not fire').not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })
})

test.describe('Event Notifications — SMS Gateway Configuration tab (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
    await page.getByRole('tab', { name: 'SMS Gateway Configuration' }).first().click()
    await page.waitForTimeout(1500)
  })

  test('gateway form shows the Enable SMS toggle', async ({ page }) => {
    await expect(page.getByText('Enable SMS', { exact: true }).first()).toBeVisible()
  })

  test('API URL field is required and editable', async ({ page }) => {
    const apiUrl = page.getByRole('textbox', { name: 'API URL' }).first()
    await expect(apiUrl).toBeVisible()
    await expect(apiUrl).toBeEditable()
    // MCP-confirmed: API URL label carries a required asterisk
    await expect(
      page.locator('.ant-form-item-required').first(),
      'No required (*) marker found on the gateway form',
    ).toBeVisible()
  })

  test('Request Type GET/POST radios render with GET selected by default', async ({ page }) => {
    // AntD radio-button keeps the native <input> hidden — assert the visible
    // label wrappers, plus the checked state on the (hidden) GET input.
    await expect(page.getByText('GET', { exact: true }).first()).toBeVisible()
    await expect(page.getByText('POST', { exact: true }).first()).toBeVisible()
    await expect(page.getByRole('radio', { name: 'GET' }).first()).toBeChecked()
  })

  test('Update button is visible and enabled', async ({ page }) => {
    const updateBtn = page.getByRole('button', { name: /^Update$/i }).first()
    await expect(updateBtn).toBeVisible()
    await expect(updateBtn).toBeEnabled()
  })

  test('clearing the required API URL and submitting surfaces an inline error', async ({ page }) => {
    const apiUrl = page.getByRole('textbox', { name: 'API URL' }).first()
    await expect(apiUrl).toBeVisible()
    await apiUrl.fill('')
    await page.getByRole('button', { name: /^Update$/i }).first().click()
    await page.waitForTimeout(1500)
    // STRONG: the inline error must name the API URL field specifically
    // (MCP-confirmed text "API URL field is required") — ties the assertion to
    // this field, not any incidental error elsewhere on the form.
    const explainError = page.locator('.ant-form-item-explain-error').filter({ hasText: /API URL/i }).first()
    await expect(
      explainError,
      'Empty API URL produced no "API URL ... required" inline error — validation missing',
    ).toBeVisible()
  })

  test('gateway config GET API fires and returns 200', async ({ page }) => {
    const responsePromise = page.waitForResponse(
      (resp) => resp.url().includes(SMS_CONFIG_API) && resp.request().method() === 'GET',
      { timeout: 20000 }
    ).catch(() => null)
    // re-open the tab via a fresh navigation to (re)trigger the config fetch
    await navigateTo(page)
    await page.getByRole('tab', { name: 'SMS Gateway Configuration' }).first().click()
    const response = await responsePromise
    expect(response, 'smsconfig GET API did not fire').not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })
})

test.describe('Event Notifications — SMS Edit resilience (Authenticated)', () => {
  test('invalid sms-edit id does not render a real SMS notification record', async ({ page }) => {
    await page.goto('/admin/event-notifications/sms/request/999999999', {
      waitUntil: 'domcontentloaded',
      timeout: 45000,
    })
    await page.waitForTimeout(6000)
    const url = page.url()
    if (!/\/999999999/.test(url)) {
      // Redirected away (404 / list) — acceptable.
      expect(url).not.toContain('/999999999')
      return
    }
    // Stayed on URL — must not render a populated SMS notification editor.
    const subject = page.getByRole('textbox', { name: /Subject|Name/i }).first()
    const subjectVisible = await subject.isVisible({ timeout: 1000 }).catch(() => false)
    const hasValue = subjectVisible ? (await subject.inputValue()).length > 0 : false
    expect(hasValue, 'Invalid sms-edit id rendered a real record').toBeFalsy()
  })

  test('SMS tabs have no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, async () => {
      await navigateTo(page)
      await page.getByRole('tab', { name: 'SMS Notification' }).first().click()
      await page.waitForTimeout(1000)
      await page.getByRole('tab', { name: 'SMS Gateway Configuration' }).first().click()
      await page.waitForTimeout(1000)
    })
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Configure SMS gateway with real API URL → Update → config persists
// QA: Test SMS gateway connectivity → success/failure feedback
// QA: Enable an SMS notification → edit content → fires on matching event
// QA: Add Http Parameters/Headers → key-value pairs saved to gateway config
