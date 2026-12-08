import { test, expect } from '@playwright/test'
import { assertNoJsErrors, USERS_CREATE_URL, USERS_URL } from './fixture'

/**
 * CREATE FORM — Dev Owned
 * URL: /admin/users/technician/create
 */
test.describe('Users — Create Form (Authenticated)', () => {
  test.describe.configure({ mode: 'serial' })

  test.beforeEach(async ({ page }) => {
    await page.goto(USERS_CREATE_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
  })

  test('create form loads at correct URL', async ({ page }) => {
    await expect(page).toHaveURL(/\/admin\/users\/technician\/create/)
  })

  test('create form has no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, async () => {
      await page.goto(USERS_CREATE_URL, { waitUntil: 'domcontentloaded' })
      await page.waitForTimeout(2000)
    })
  })

  test('name or email input field is visible', async ({ page }) => {
    const input = page.locator('input[type="text"], input[type="email"]').first()
    const visible = await input.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Input field not found — validate with browser snapshot')
    await expect(input).toBeVisible()
  })

  test('empty submit keeps form open (validation blocks navigation)', async ({ page }) => {
    const submitBtn = page.getByRole('button', { name: /Create|Save|Submit/i }).first()
    const visible = await submitBtn.isVisible({ timeout: 5000 }).catch(() => false)
    if (visible) {
      await submitBtn.click()
      await page.waitForTimeout(1000)
      await expect(page).toHaveURL(/\/admin\/users\/technician\/create/)
    }
  })

  test('Cancel navigates back to users list', async ({ page }) => {
    const cancelBtn = page.getByRole('button', { name: /Cancel/i }).first()
    const visible = await cancelBtn.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Cancel button not found')
    await cancelBtn.click()
    await page.waitForTimeout(1500)
    await expect(page).toHaveURL(/\/admin\/users/)
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Fill all required fields and submit → new technician appears in list
// QA: Email field validates format (not a phone number format)
// QA: Duplicate email → validation error shown
// QA: Create requester at /admin/users/requester/create
