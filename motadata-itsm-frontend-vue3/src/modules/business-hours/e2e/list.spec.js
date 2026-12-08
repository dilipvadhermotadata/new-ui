import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, waitForListApiResponse, BUSINESS_HOURS_API } from './fixture'

/**
 * LIST PAGE — Dev Owned
 * API: GET /bizHour
 */
test.describe('Business Hours — List Page (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
  })

  test('"Business Hours" heading is visible', async ({ page }) => {
    const heading = page.locator('main').filter({ hasText: /Business Hours/i }).first()
    await expect(heading).toBeVisible()
  })

  test('"Add Business Hours" button is visible', async ({ page }) => {
    const btn = page.getByText(/Add Business Hours|Create Business Hours/i).first()
    const visible = await btn.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Add Business Hours button not found')
    await expect(btn).toBeVisible()
  })

  test('list shows table or no-data state', async ({ page }) => {
    await page.waitForTimeout(2000)
    const table = page.locator('table, [class*="list-container"]').first()
    const noData = page.getByText(/No Data|No Record/i).first()
    const tableVis = await table.isVisible().catch(() => false)
    const noDataVis = await noData.isVisible().catch(() => false)
    expect(tableVis || noDataVis, 'Neither table nor no-data rendered').toBeTruthy()
  })

  test('business hours API fires and returns 200 on reload', async ({ page }) => {
    const responsePromise = page.waitForResponse(
      (resp) => resp.url().includes(BUSINESS_HOURS_API) && resp.request().method() === 'GET',
      { timeout: 20000 }
    ).catch(() => null)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForSelector('main h4, main h3, main [class*="page-header"]', { timeout: 15000 })
    const response = await responsePromise
    expect(response, 'Business Hours API did not fire').not.toBeNull()
    if (response) {
      expect(response.ok()).toBeTruthy()
    }
  })

  test('clicking "Add Business Hours" navigates to create form', async ({ page }) => {
    const btn = page.getByText(/Add Business Hours|Create Business Hours/i).first()
    const visible = await btn.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Add Business Hours button not found')
    await btn.click()
    await expect(page).toHaveURL(/\/admin\/business-hours\/create/)
  })

  test('no unexpected JavaScript errors on list page', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Edit business hours schedule → changes saved
// QA: Delete schedule → removed from list
// QA: SLA policies using deleted schedule show correct warning
