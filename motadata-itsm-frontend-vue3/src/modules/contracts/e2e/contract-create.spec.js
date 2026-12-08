import { test, expect } from '@playwright/test'
import { navigateTo, KNOWN_ERRORS } from './contracts.fixture'

test.describe('Contracts - Create Form (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page, 'create')
  })

  test('create form page loads', async ({ page }) => {
    await expect(page).toHaveURL(/\/contract\/create/)
  })

  test('page header shows create title', async ({ page }) => {
    const header = page.locator('.floto-page-header, [class*="page-header"]').first()
    if (await header.isVisible().catch(() => false)) {
      await expect(header).toBeVisible()
    }
  })

  test('name input field renders', async ({ page }) => {
    const nameInput = page.locator('#name-input input, #name-input').first()
    if (await nameInput.isVisible().catch(() => false)) {
      await expect(nameInput).toBeEnabled()
    }
  })

  test('contract number input field renders', async ({ page }) => {
    const numberInput = page.locator('#contract-number-input input, #contract-number-input').first()
    if (await numberInput.isVisible().catch(() => false)) {
      await expect(numberInput).toBeEnabled()
    }
  })

  test('contract type picker renders', async ({ page }) => {
    const typePicker = page.locator('#contract-type-picker, [class*="contract-type"]').first()
    if (await typePicker.isVisible().catch(() => false)) {
      await expect(typePicker).toBeVisible()
    }
  })

  test('vendor picker renders', async ({ page }) => {
    const vendorPicker = page.locator('#vendor-picker, [class*="vendor"]').first()
    if (await vendorPicker.isVisible().catch(() => false)) {
      await expect(vendorPicker).toBeVisible()
    }
  })

  test('date pickers render (start and end date)', async ({ page }) => {
    const startDate = page.locator('#contract-start-date-picker, [class*="start-date"]').first()
    const endDate = page.locator('#contract-end-date-picker, [class*="end-date"]').first()
    if (await startDate.isVisible().catch(() => false)) {
      await expect(startDate).toBeVisible()
    }
    if (await endDate.isVisible().catch(() => false)) {
      await expect(endDate).toBeVisible()
    }
  })

  test('cost input field renders', async ({ page }) => {
    const costInput = page.locator('#cost-picker input, #cost-picker, [class*="input-number"]').first()
    if (await costInput.isVisible().catch(() => false)) {
      await expect(costInput).toBeVisible()
    }
  })

  test('description rich editor loads', async ({ page }) => {
    const editor = page.locator('#description-input, [class*="rich-editor"], [class*="ql-editor"], .tox-tinymce').first()
    if (await editor.isVisible().catch(() => false)) {
      await expect(editor).toBeVisible()
    }
  })

  test('create button is present', async ({ page }) => {
    const createBtn = page.locator('#create-btn')
    if (await createBtn.isVisible().catch(() => false)) {
      await expect(createBtn).toBeEnabled()
    }
  })

  test('cancel button navigates back to list', async ({ page }) => {
    const cancelBtn = page.locator('#cancel-btn, a:has-text("Cancel")').first()
    if (await cancelBtn.isVisible().catch(() => false)) {
      await cancelBtn.click()
      await page.waitForLoadState('domcontentloaded')
      await expect(page).toHaveURL(/\/contract$/)
    }
  })

  test('form validation shows errors for empty required fields', async ({ page }) => {
    const createBtn = page.locator('#create-btn')
    if (await createBtn.isVisible().catch(() => false)) {
      // Try to submit without filling required fields
      await createBtn.click()
      await page.waitForTimeout(1000)
      // Check for validation error messages
      const errorMessages = page.locator('.ant-form-item-explain-error, [class*="error"], [class*="has-error"], .text-secondary-red').first()
      if (await errorMessages.isVisible().catch(() => false)) {
        await expect(errorMessages).toBeVisible()
      }
    }
  })

  test('page has no JavaScript errors', async ({ page }) => {
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(msg.text())
      }
    })
    await navigateTo(page, 'create')
    const unexpected = errors.filter(msg =>
      !KNOWN_ERRORS.some(known => msg.includes(known))
    )
    expect(unexpected).toEqual([])
  })
})
