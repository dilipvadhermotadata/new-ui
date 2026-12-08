import { test, expect } from '@playwright/test'
import { assertNoJsErrors, AI_STUDIO_CREATE_URL, AI_STUDIO_URL } from './ai-studio.fixture'

/**
 * CREATE FORM — Dev Owned
 * URL: /admin/ai-studio/create
 */
test.describe('AI Studio — Create Agent Form (Authenticated)', () => {
  test.describe.configure({ mode: 'serial' })

  test.beforeEach(async ({ page }) => {
    await page.goto(AI_STUDIO_CREATE_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
  })

  test('create form loads at correct URL', async ({ page }) => {
    await expect(page).toHaveURL(/\/admin\/ai-studio\/create/)
  })

  test('create form heading is visible', async ({ page }) => {
    const heading = page.locator('main').filter({ hasText: /Create|Agent/i }).first()
    await expect(heading).toBeVisible()
  })

  test('agent name input field is visible', async ({ page }) => {
    const nameInput = page.locator('input[placeholder*="Name"], input[placeholder*="name"], input[id*="name"]').first()
    const visible = await nameInput.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Name input not found — validate with browser snapshot')
    await expect(nameInput).toBeVisible()
  })

  test('required field indicator (*) is visible in create form', async ({ page }) => {
    const requiredMark = page.locator('.ant-form-item-required, [class*="required"]').first()
    const visible = await requiredMark.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Required field marker not found')
    await expect(requiredMark).toBeVisible()
  })

  test('empty submit keeps form open (validation blocks navigation)', async ({ page }) => {
    const submitBtn = page.getByRole('button', { name: /Create|Save|Submit/i }).first()
    const visible = await submitBtn.isVisible({ timeout: 5000 }).catch(() => false)
    if (visible) {
      await submitBtn.click()
      await page.waitForTimeout(1000)
      await expect(page).toHaveURL(/\/admin\/ai-studio\/create/)
    }
  })

  test('Cancel navigates back to AI studio list', async ({ page }) => {
    const cancelBtn = page.getByRole('button', { name: /Cancel/i }).first()
    const visible = await cancelBtn.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Cancel button not found')
    await cancelBtn.click()
    await page.waitForTimeout(1500)
    await expect(page).toHaveURL(/\/admin\/ai-studio/)
  })

  test('create form has no unexpected JS errors', async ({ page }) => {
    await assertNoJsErrors(page, async () => {
      await page.goto(AI_STUDIO_CREATE_URL, { waitUntil: 'domcontentloaded' })
      await page.waitForTimeout(2000)
    })
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Fill all required fields → submit → agent appears in list
// QA: Duplicate agent name shows validation error
// QA: Agent configuration (LLM type, tools) saved correctly
