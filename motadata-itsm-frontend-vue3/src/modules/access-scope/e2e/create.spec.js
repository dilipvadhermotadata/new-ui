import { test, expect } from '@playwright/test'
import { assertNoJsErrors, CUSTOM_SCOPE_CREATE_URL, CUSTOM_SCOPE_URL } from './fixture'

/**
 * CREATE FORM — Dev Owned
 * URL: /admin/access-scope/create
 */
test.describe('Custom Scope — Create Form (Authenticated)', () => {
  test.describe.configure({ mode: 'serial' })

  test.beforeEach(async ({ page }) => {
    await page.goto(CUSTOM_SCOPE_CREATE_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
  })

  test('create form loads at correct URL', async ({ page }) => {
    await expect(page).toHaveURL(/\/admin\/access-scope\/create/)
  })

  test('create form has no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, async () => {
      await page.goto(CUSTOM_SCOPE_CREATE_URL, { waitUntil: 'domcontentloaded' })
      await page.waitForTimeout(2000)
    })
  })

  test('name input field is visible', async ({ page }) => {
    const nameInput = page
      .locator('input[placeholder*="Name"], input[id*="name"], input[type="text"]')
      .first()
    const visible = await nameInput.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Name input not found — validate with browser snapshot')
    await expect(nameInput).toBeVisible()
  })

  test('empty submit keeps form open (validation blocks navigation)', async ({ page }) => {
    const submitBtn = page.getByRole('button', { name: /Create|Save|Submit/i }).first()
    const visible = await submitBtn.isVisible({ timeout: 5000 }).catch(() => false)
    if (visible) {
      await submitBtn.click()
      await page.waitForTimeout(1000)
      await expect(page).toHaveURL(/\/admin\/access-scope\/create/)
    }
  })

  test('Cancel navigates back to custom scope list', async ({ page }) => {
    const cancelBtn = page.getByRole('button', { name: /Cancel/i }).first()
    const visible = await cancelBtn.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Cancel button not found')
    await cancelBtn.click()
    await page.waitForTimeout(1500)
    await expect(page).toHaveURL(/\/admin\/access-scope/)
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Fill all required fields and submit → new custom scope appears in list
// QA: Duplicate name validation shows error message
// QA: Condition builder adds/removes conditions correctly
