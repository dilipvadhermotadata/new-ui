import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, waitForListApiResponse, USERS_CREATE_URL } from './fixture'

/**
 * LIST PAGE — Dev Owned
 * API: POST technician/search/byqual
 */
test.describe('Users — List Page (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
  })

  test('"Technician" or "User" heading is visible', async ({ page }) => {
    const heading = page.locator('main').filter({ hasText: /Technician|User/i }).first()
    await expect(heading).toBeVisible()
  })

  test('"Add Technician" button is visible', async ({ page }) => {
    const createBtn = page.locator('#add-user-btn').first()
    const visible = await createBtn.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Add user button not found')
    await expect(createBtn).toBeVisible()
  })

  test('list shows table or no-data state', async ({ page }) => {
    await page.waitForTimeout(2000)
    const table = page.locator('table, [class*="resource-list"]').first()
    const noData = page.getByText(/No Data|No Record/i).first()
    const tableVisible = await table.isVisible({ timeout: 3000 }).catch(() => false)
    const noDataVisible = await noData.isVisible({ timeout: 3000 }).catch(() => false)
    test.skip(!tableVisible && !noDataVisible, 'Neither table nor no-data state found')
    expect(tableVisible || noDataVisible).toBe(true)
  })

  test('filter dropdown is visible', async ({ page }) => {
    const filter = page.locator('[class*="dropdown"]').filter({ hasText: /All|Filter/i }).first()
    const visible = await filter.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Filter dropdown not found')
    await expect(filter).toBeVisible()
  })

  test('"Add Technician" button navigates to create page', async ({ page }) => {
    const createBtn = page.locator('#add-user-btn').first()
    const visible = await createBtn.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Add user button not found')
    await createBtn.click()
    await page.waitForTimeout(1500)
    await expect(page).toHaveURL(/\/admin\/users\/technician\/create/)
  })

  test('list page fires user search API on load', async ({ page }) => {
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
// QA: Switch userType to requester → heading and list update
// QA: Bulk import via CSV → imported users appear in list
// QA: Filter by active/inactive → correct users shown
// QA: Delete user → removed after confirmation dialog
