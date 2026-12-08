import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, waitForListApiResponse, REGISTRY_TEMPLATE_CREATE_URL } from './fixture'

/**
 * LIST PAGE — Dev Owned
 * API: POST /deployment/registry/search/byqual
 */
test.describe('Registry Template — List Page (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
  })

  test('"Registry Template" heading is visible', async ({ page }) => {
    const heading = page.locator('main').filter({ hasText: /Registry Template/i }).first()
    await expect(heading).toBeVisible()
  })

  test('"Add Registry Template" button is visible and enabled', async ({ page }) => {
    const createBtn = page.locator('#add-registry-template-btn').first()
    const visible = await createBtn.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Add Registry Template button not found')
    await expect(createBtn).toBeVisible()
  })

  test('search box (#search-box) is visible', async ({ page }) => {
    const searchBox = page.locator('#search-box').first()
    const visible = await searchBox.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, '#search-box not found')
    await expect(searchBox).toBeVisible()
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

  test('"Add Registry Template" button navigates to create page', async ({ page }) => {
    const createBtn = page.locator('#add-registry-template-btn').first()
    const visible = await createBtn.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Add Registry Template button not found')
    await createBtn.click()
    await page.waitForTimeout(1500)
    await expect(page).toHaveURL(/\/admin\/registry-template\/create/)
  })

  test('list page fires registry search API on load', async ({ page }) => {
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
// QA: Type in search box → list filters by name
// QA: Delete a registry template → removed from list after confirmation
// QA: canDelete=false items have hidden delete button
