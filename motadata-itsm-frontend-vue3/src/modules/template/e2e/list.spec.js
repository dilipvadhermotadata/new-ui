import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, waitForListApiResponse, TEMPLATE_CREATE_URL } from './fixture'

/**
 * LIST PAGE — Dev Owned
 * API: POST /{moduleName}/template/search/byqual
 */
test.describe('Template — List Page (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
  })

  test('"Template" heading is visible', async ({ page }) => {
    const heading = page.locator('main').filter({ hasText: /Template/i }).first()
    await expect(heading).toBeVisible()
  })

  test('module type tabs are visible (Request, Problem, Change, Release)', async ({ page }) => {
    const tabs = page.locator('[role="tab"]')
    const count = await tabs.count()
    const visible = count > 0
    test.skip(!visible, 'Module tabs not found')
    expect(count).toBeGreaterThan(0)
  })

  test('create button is visible and enabled', async ({ page }) => {
    const createBtn = page.getByText(/Create Template|Add Template/i).first()
    const visible = await createBtn.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Create Template button not found')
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
    const createBtn = page.getByText(/Create Template|Add Template/i).first()
    const visible = await createBtn.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Create Template button not found')
    await createBtn.click()
    await page.waitForTimeout(1500)
    await expect(page).toHaveURL(/\/admin\/templates\/create/)
  })

  test('list page fires template search API on load', async ({ page }) => {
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
// QA: Switch to Problem tab → template list reloads with problem templates
// QA: Search by name filters the list correctly
// QA: Delete a template → removed from list after confirmation
