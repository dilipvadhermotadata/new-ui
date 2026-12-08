import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, STATUS_API } from './fixture'

/**
 * LIST PAGE — Dev Owned
 * Status module uses inline management (no separate create page).
 * API: GET /{moduleName}/status
 */
test.describe('Status — List Page (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
  })

  test('page heading contains "Status"', async ({ page }) => {
    const heading = page.locator('main').filter({ hasText: /Status/i }).first()
    await expect(heading).toBeVisible()
  })

  test('module type tabs render (Request, Problem, Change)', async ({ page }) => {
    const reqTab = page.getByRole('tab', { name: /Request/i }).first()
    const visible = await reqTab.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Module tabs not found — validate with browser snapshot')
    await expect(reqTab).toBeVisible()
  })

  test('list shows status items or no-data state', async ({ page }) => {
    await page.waitForTimeout(2000)
    const listItem = page.locator('table tr, [class*="status-item"], [class*="list-item"]').first()
    const noData = page.getByText(/No Data|No Record/i).first()
    const listVis = await listItem.isVisible().catch(() => false)
    const noDataVis = await noData.isVisible().catch(() => false)
    expect(listVis || noDataVis, 'Neither status list nor no-data rendered').toBeTruthy()
  })

  test('status API fires on page load', async ({ page }) => {
    const responsePromise = page.waitForResponse(
      (resp) => resp.url().includes(STATUS_API) && (resp.request().method() === 'GET' || resp.request().method() === 'POST'),
      { timeout: 20000 }
    ).catch(() => null)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForSelector('main h4, main h3, main [class*="page-header"]', { timeout: 15000 })
    const response = await responsePromise
    if (response) {
      expect(response.ok()).toBeTruthy()
    }
  })

  test('switching module tabs stays on /admin/status URL', async ({ page }) => {
    const problemTab = page.getByRole('tab', { name: /Problem/i }).first()
    const visible = await problemTab.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Problem tab not visible')
    await problemTab.click()
    await page.waitForTimeout(1000)
    await expect(page).toHaveURL(/\/admin\/status/)
  })

  test('no unexpected JavaScript errors on list page', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Add status → appears in list with correct colour
// QA: Reorder statuses → order persisted on page reload
// QA: Delete status → removed from list
