import { test, expect } from '@playwright/test'
import { navigateTo, KNOWN_ERRORS } from './support-portal.fixture'

test.describe('Support Portal - CSV Import (Authenticated)', () => {
  test('CSV import list page loads', async ({ page }) => {
    await navigateTo(page, 'import-csv-list')
    await expect(page).toHaveURL(/\/support-portal\/import-csv-list/)
  })

  test('import list renders', async ({ page }) => {
    await navigateTo(page, 'import-csv-list')
    await page.waitForTimeout(2000)
    const body = page.locator('body')
    await expect(body).not.toBeEmpty()
  })

  test('CSV import page has no JavaScript errors', async ({ page }) => {
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text())
    })
    await navigateTo(page, 'import-csv-list')
    const unexpected = errors.filter(msg => !KNOWN_ERRORS.some(known => msg.includes(known)))
    expect(unexpected).toEqual([])
  })
})
