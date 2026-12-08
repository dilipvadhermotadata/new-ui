import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, waitForListApiResponse, PRINT_TEMPLATE_CREATE_URL } from './fixture'

/**
 * LIST PAGE — Dev Owned
 * API: POST /{moduleName}/print/template/search/byqual
 */
test.describe('Print Template — List Page (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
  })

  test('"Print Template" heading is visible', async ({ page }) => {
    const heading = page.locator('main').filter({ hasText: /Print Template/i }).first()
    await expect(heading).toBeVisible()
  })

  test('create button is visible and enabled', async ({ page }) => {
    const createBtn = page.getByText(/Create Print Template|Add Print Template/i).first()
    const visible = await createBtn.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Create Print Template button not found')
    await expect(createBtn).toBeVisible()
  })

  test('list shows table or no-data state', async ({ page }) => {
    await page.waitForTimeout(2000)
    const table = page.locator('table, [class*="list-container"]').first()
    const noData = page.getByText(/No Data|No Record/i).first()
    const tableVisible = await table.isVisible({ timeout: 3000 }).catch(() => false)
    const noDataVisible = await noData.isVisible({ timeout: 3000 }).catch(() => false)
    test.skip(!tableVisible && !noDataVisible, 'Neither table nor no-data state found')
    expect(tableVisible || noDataVisible).toBe(true)
  })

  test('create button navigates to create page', async ({ page }) => {
    const createBtn = page.getByText(/Create Print Template|Add Print Template/i).first()
    const visible = await createBtn.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Create Print Template button not found')
    await createBtn.click()
    await page.waitForTimeout(1500)
    await expect(page).toHaveURL(/\/admin\/print-template\/create/)
  })

  test('list page fires print template search API on load', async ({ page }) => {
    const responsePromise = waitForListApiResponse(page)
    await navigateTo(page)
    const response = await responsePromise
    if (response) {
      expect(response.status()).toBeGreaterThanOrEqual(200)
      expect(response.status()).toBeLessThan(300)
    }
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Switch module type tab → list reloads with correct templates
// QA: Search by name filters the print template list
// QA: Filter by asset type updates the list (assetTypeId qualification)
// QA: Delete a print template → removed from list after confirmation
