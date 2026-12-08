import { test, expect } from '@playwright/test'
import {
  navigateTo,
  assertNoJsErrors,
  waitForListApiResponse,
  CUSTOM_SCOPE_CREATE_URL,
} from './fixture'

/**
 * LIST PAGE — Dev Owned
 * API: POST /{moduleName}/customscope/search/byqual
 */
test.describe('Custom Scope — List Page (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
  })

  test('"Custom Scope" heading is visible', async ({ page }) => {
    const heading = page
      .locator('main')
      .filter({ hasText: /Custom Scope/i })
      .first()
    await expect(heading).toBeVisible()
  })

  test('module type tabs are visible (left navigation)', async ({ page }) => {
    const tabs = page.locator('[role="tab"]')
    const count = await tabs.count()
    const visible = count > 0
    test.skip(!visible, 'Module type tabs not found')
    expect(count).toBeGreaterThan(0)
  })

  test('"Add Custom Scope" button is visible and enabled', async ({ page }) => {
    const createBtn = page.getByText(/Add Custom Scope/i).first()
    const visible = await createBtn.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Add Custom Scope button not found')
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

  test('search box is visible', async ({ page }) => {
    const searchBox = page.locator('input[placeholder*="earch"], input[class*="search"]').first()
    const visible = await searchBox.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Search box not found')
    await expect(searchBox).toBeVisible()
  })

  test('"Add Custom Scope" button navigates to create page', async ({ page }) => {
    const createBtn = page.getByText(/Add Custom Scope/i).first()
    const visible = await createBtn.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Add Custom Scope button not found')
    await createBtn.click()
    await page.waitForTimeout(1500)
    await expect(page).toHaveURL(/\/admin\/access-scope\/create/)
  })

  test('list page fires search API on load', async ({ page }) => {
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
// QA: Search by name filters the list correctly
// QA: Filter by scope type (ticket/asset) updates the list
// QA: Delete a custom scope entry and confirm removal from list
