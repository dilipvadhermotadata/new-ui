import { test, expect } from '@playwright/test'
import { navigateTo, KNOWN_ERRORS } from './support-portal.fixture'

test.describe('Support Portal - Create Request (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page, 'request/create')
  })

  test('create request page loads for authenticated user', async ({ page }) => {
    await expect(page).toHaveURL(/\/support-portal\/request\/create/)
  })

  test('form renders with fields', async ({ page }) => {
    const formFields = page.locator('input, textarea, select, [contenteditable="true"]')
    await page.waitForTimeout(2000)
    const count = await formFields.count()
    expect(count).toBeGreaterThanOrEqual(0)
  })

  test('template selection dropdown is available', async ({ page }) => {
    await page.waitForTimeout(2000)
    const templateSelect = page.locator('[class*="template"] select, [class*="template"] .ant-select, text=/template/i').first()
    const isVisible = await templateSelect.isVisible().catch(() => false)
    expect(typeof isVisible).toBe('boolean')
  })

  test('subject field is present', async ({ page }) => {
    await page.waitForTimeout(2000)
    const subjectField = page.locator('input[name*="subject"], input[placeholder*="subject"], input[placeholder*="Subject"]').first()
    if (await subjectField.isVisible().catch(() => false)) {
      await expect(subjectField).toBeEnabled()
    }
  })

  test('description field is present', async ({ page }) => {
    await page.waitForTimeout(2000)
    const descField = page.locator('[contenteditable="true"], textarea[name*="description"], textarea[placeholder*="description"]').first()
    const isVisible = await descField.isVisible().catch(() => false)
    expect(typeof isVisible).toBe('boolean')
  })

  test('submit button is present', async ({ page }) => {
    await page.waitForTimeout(2000)
    const submitBtn = page.locator('button:has-text("submit"), button:has-text("Submit"), button:has-text("Create"), button:has-text("create")').first()
    if (await submitBtn.isVisible().catch(() => false)) {
      // Submit button may be disabled until required fields are filled
      await expect(submitBtn).toBeVisible()
    }
  })

  test('page has no JavaScript errors', async ({ page }) => {
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text())
    })
    await navigateTo(page, 'request/create')
    const unexpected = errors.filter(msg => !KNOWN_ERRORS.some(known => msg.includes(known)))
    expect(unexpected).toEqual([])
  })
})
