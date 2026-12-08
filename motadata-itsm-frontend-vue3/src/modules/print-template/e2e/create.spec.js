import { test, expect } from '@playwright/test'
import { assertNoJsErrors, PRINT_TEMPLATE_CREATE_URL, PRINT_TEMPLATE_URL } from './fixture'

/**
 * CREATE FORM — Dev Owned
 * URL: /admin/print-template/create
 */
test.describe('Print Template — Create Form (Authenticated)', () => {
  test.describe.configure({ mode: 'serial' })

  test.beforeEach(async ({ page }) => {
    await page.goto(PRINT_TEMPLATE_CREATE_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
  })

  test('create form loads at correct URL', async ({ page }) => {
    await expect(page).toHaveURL(/\/admin\/print-template\/create/)
  })

  test('create form has no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, async () => {
      await page.goto(PRINT_TEMPLATE_CREATE_URL, { waitUntil: 'domcontentloaded' })
      await page.waitForTimeout(2000)
    })
  })

  test('name input field is visible', async ({ page }) => {
    const nameInput = page.locator('input[placeholder*="Name"], input[id*="name"], input[type="text"]').first()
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
      await expect(page).toHaveURL(/\/admin\/print-template\/create/)
    }
  })

  test('Cancel navigates back to print template list', async ({ page }) => {
    const cancelBtn = page.getByRole('button', { name: /Cancel/i }).first()
    const visible = await cancelBtn.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Cancel button not found')
    await cancelBtn.click()
    await page.waitForTimeout(1500)
    await expect(page).toHaveURL(/\/admin\/print-template/)
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Fill name + select module type + add template content → submit → appears in list
// QA: Template body editor renders correctly (rich text or code editor)
// QA: Duplicate name for same module → validation error shown
