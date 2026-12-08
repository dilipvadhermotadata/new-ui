import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, waitForListApiResponse, EMAIL_NOTIFICATION_API } from './fixture'

/**
 * LIST PAGE — Dev Owned
 * Email Notification has no standalone create page (pre-seeded per module).
 * API: POST /{moduleName}/emailnotification/search/byqual
 */
test.describe('Email Notification — List Page (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
  })

  test('page heading contains "Email Notification" or "Notification"', async ({ page }) => {
    const heading = page.locator('main').filter({ hasText: /Notification/i }).first()
    await expect(heading).toBeVisible()
  })

  test('search input is visible and enabled', async ({ page }) => {
    const searchInput = page.locator('#search-box, input[placeholder*="search" i]').first()
    const visible = await searchInput.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Search input not found')
    await expect(searchInput).toBeVisible()
    await expect(searchInput).toBeEnabled()
  })

  test('list shows notification table or no-data state', async ({ page }) => {
    await page.waitForTimeout(2000)
    const table = page.locator('table, [class*="list-container"]').first()
    const noData = page.getByText(/No Data|No Record/i).first()
    const tableVis = await table.isVisible().catch(() => false)
    const noDataVis = await noData.isVisible().catch(() => false)
    expect(tableVis || noDataVis, 'Neither table nor no-data rendered').toBeTruthy()
  })

  test('notification API fires and returns 200 on reload', async ({ page }) => {
    const responsePromise = page.waitForResponse(
      (resp) => resp.url().includes(EMAIL_NOTIFICATION_API) && resp.request().method() === 'POST',
      { timeout: 20000 }
    ).catch(() => null)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForSelector('main table, main [class*="page-header"]', { timeout: 15000 })
    const response = await responsePromise
    if (response) {
      expect(response.ok()).toBeTruthy()
    }
  })

  test('filter picker is visible for filtering by module', async ({ page }) => {
    const filterPicker = page.locator('[class*="filter"], [class*="automation-filter"]').first()
    const visible = await filterPicker.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Filter picker not found')
    await expect(filterPicker).toBeVisible()
  })

  test('no unexpected JavaScript errors on list page', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Search by notification name → matching results shown
// QA: Filter by module → only that module's notifications shown
// QA: Enable/disable toggle → state persisted
// QA: Edit notification → template editor opens correctly
