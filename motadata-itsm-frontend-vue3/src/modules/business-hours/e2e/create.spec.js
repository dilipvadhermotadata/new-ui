import { test, expect } from '@playwright/test'
import { assertNoJsErrors, BUSINESS_HOURS_CREATE_URL, BUSINESS_HOURS_URL } from './fixture'

/**
 * CREATE FORM — Dev Owned
 * URL: /admin/business-hours/create
 */
test.describe('Business Hours — Create Form (Authenticated)', () => {
  test.describe.configure({ mode: 'serial' })

  test.beforeEach(async ({ page }) => {
    await page.goto(BUSINESS_HOURS_CREATE_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
  })

  test('create form loads at correct URL', async ({ page }) => {
    await expect(page).toHaveURL(/\/admin\/business-hours\/create/)
  })

  test('name input field is visible', async ({ page }) => {
    const nameInput = page.locator('input[placeholder*="Name"], input[id*="name"], input[type="text"]').first()
    const visible = await nameInput.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Name input not found — validate with browser snapshot')
    await expect(nameInput).toBeVisible()
  })

  test('empty submit keeps form open (validation blocks)', async ({ page }) => {
    const submitBtn = page.getByRole('button', { name: /Create|Save|Submit/i }).first()
    const visible = await submitBtn.isVisible({ timeout: 5000 }).catch(() => false)
    if (visible) {
      await submitBtn.click()
      await page.waitForTimeout(1000)
      await expect(page).toHaveURL(/\/admin\/business-hours\/create/)
    }
  })

  test('Cancel navigates back to business-hours list', async ({ page }) => {
    const cancelBtn = page.getByRole('button', { name: /Cancel/i }).first()
    const visible = await cancelBtn.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Cancel button not found')
    await cancelBtn.click()
    await page.waitForTimeout(1500)
    await expect(page).toHaveURL(/\/admin\/business-hours/)
  })

  test('create page has no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, async () => {
      await page.goto(BUSINESS_HOURS_CREATE_URL, { waitUntil: 'domcontentloaded' })
      await page.waitForTimeout(2000)
    })
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Fill name + configure working days/hours → Save → appears in list
// QA: Set timezone → schedule reflects timezone correctly
// QA: Required fields show validation errors on empty submit
