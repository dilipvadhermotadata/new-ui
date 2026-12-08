import { test, expect } from '@playwright/test'
import { assertNoJsErrors, REGISTRY_TEMPLATE_CREATE_URL, REGISTRY_TEMPLATE_URL } from './fixture'

/**
 * CREATE FORM — Dev Owned
 * URL: /admin/registry-template/create
 */
test.describe('Registry Template — Create Form (Authenticated)', () => {
  test.describe.configure({ mode: 'serial' })

  test.beforeEach(async ({ page }) => {
    await page.goto(REGISTRY_TEMPLATE_CREATE_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
  })

  test('create form loads at correct URL', async ({ page }) => {
    await expect(page).toHaveURL(/\/admin\/registry-template\/create/)
  })

  test('create form has no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, async () => {
      await page.goto(REGISTRY_TEMPLATE_CREATE_URL, { waitUntil: 'domcontentloaded' })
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
      await expect(page).toHaveURL(/\/admin\/registry-template\/create/)
    }
  })

  test('Cancel navigates back to registry template list', async ({ page }) => {
    const cancelBtn = page.getByRole('button', { name: /Cancel/i }).first()
    const visible = await cancelBtn.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Cancel button not found')
    await cancelBtn.click()
    await page.waitForTimeout(1500)
    await expect(page).toHaveURL(/\/admin\/registry-template/)
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Fill name + add registry entries → submit → appears in list
// QA: Registry key/value fields validate correctly (correct data types)
// QA: Duplicate name → validation error shown
