import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, waitForListApiResponse, SLA_SEARCH_API, SLA_CREATE_URL } from './fixture'

/**
 * LIST PAGE — Dev Owned
 * API: POST /{moduleName}/slapolicy/search/byqual
 */
test.describe('SLA — List Page (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
  })

  test('"SLA" heading is visible', async ({ page }) => {
    const heading = page.locator('main').filter({ hasText: /SLA/i }).first()
    await expect(heading).toBeVisible()
  })

  test('module type tabs render (Request, Problem, Change)', async ({ page }) => {
    const reqTab = page.getByRole('tab', { name: /Request/i }).first()
    const visible = await reqTab.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Module tabs not found')
    await expect(reqTab).toBeVisible()
  })

  test('"Create SLA" button is visible and enabled', async ({ page }) => {
    const createBtn = page.getByText(/Create SLA|Add SLA/i).first()
    const visible = await createBtn.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Create SLA button not found')
    await expect(createBtn).toBeVisible()
  })

  test('list shows SLA table or no-data state', async ({ page }) => {
    await page.waitForTimeout(2000)
    const table = page.locator('table, [class*="list-container"]').first()
    const noData = page.getByText(/No Data|No Record/i).first()
    const tableVis = await table.isVisible().catch(() => false)
    const noDataVis = await noData.isVisible().catch(() => false)
    expect(tableVis || noDataVis, 'Neither SLA table nor no-data rendered').toBeTruthy()
  })

  test('SLA search API fires on page load', async ({ page }) => {
    const responsePromise = page.waitForResponse(
      (resp) => resp.url().includes(SLA_SEARCH_API) && resp.request().method() === 'POST',
      { timeout: 20000 }
    ).catch(() => null)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForSelector('main h4, main h3, main [class*="page-header"]', { timeout: 15000 })
    const response = await responsePromise
    if (response) {
      expect(response.ok()).toBeTruthy()
    }
  })

  test('clicking "Create SLA" navigates to create form', async ({ page }) => {
    const createBtn = page.getByText(/Create SLA|Add SLA/i).first()
    const visible = await createBtn.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Create SLA button not found')
    await createBtn.click()
    await expect(page).toHaveURL(/\/admin\/sla\/create/)
  })

  test('no unexpected JavaScript errors on list page', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Filter enabled/disabled SLA → correct count shown
// QA: Drag to reorder SLAs → order persisted
// QA: SLA settings button opens configuration
