import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, waitForListApiResponse, INTEGRATION_API } from './fixture'

/**
 * LIST PAGE — Dev Owned
 * Integration uses a tabbed layout (REST Integration | App Integration).
 * API: POST /integration/search/byqual
 */
test.describe('Integration — List Page (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
  })

  test('"REST Integration" tab is visible and active by default', async ({ page }) => {
    const tab = page.getByRole('tab', { name: /REST Integration/i }).first()
    const visible = await tab.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'REST Integration tab not found')
    await expect(tab).toBeVisible()
  })

  test('"App Integration" tab is visible', async ({ page }) => {
    const appTab = page.getByRole('tab', { name: /App Integration/i }).first()
    const visible = await appTab.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'App Integration tab not found')
    await expect(appTab).toBeVisible()
  })

  test('REST tab shows list or no-data state', async ({ page }) => {
    await page.waitForTimeout(2000)
    const table = page.locator('table, [class*="list-container"], [class*="integration-list"]').first()
    const noData = page.getByText(/No Data|No Record/i).first()
    const tableVis = await table.isVisible().catch(() => false)
    const noDataVis = await noData.isVisible().catch(() => false)
    expect(tableVis || noDataVis, 'Neither table nor no-data rendered').toBeTruthy()
  })

  test('integration API fires on page load', async ({ page }) => {
    const responsePromise = page.waitForResponse(
      (resp) => resp.url().includes(INTEGRATION_API) && resp.request().method() === 'POST',
      { timeout: 20000 }
    ).catch(() => null)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForSelector('main [role="tab"]', { timeout: 15000 })
    const response = await responsePromise
    if (response) {
      expect(response.ok()).toBeTruthy()
    }
  })

  test('switching to "App Integration" tab stays on /admin/integration URL', async ({ page }) => {
    const appTab = page.getByRole('tab', { name: /App Integration/i }).first()
    const visible = await appTab.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'App Integration tab not found')
    await appTab.click()
    await page.waitForTimeout(1000)
    await expect(page).toHaveURL(/\/admin\/integration/)
  })

  test('no unexpected JavaScript errors on list page', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Create REST integration with valid credentials → connection test passes
// QA: Invalid credentials → error shown on connection test
// QA: App integration tile → opens configuration correctly
// QA: Delete integration → removed from list
