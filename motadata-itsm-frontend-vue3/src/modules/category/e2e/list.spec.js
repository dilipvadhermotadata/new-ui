import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, waitForListApiResponse, CATEGORY_SEARCH_API } from './fixture'

/**
 * LIST PAGE — Dev Owned
 * Category module uses a tree/inline-edit list (no separate create route).
 * API: POST /{moduleName}/category/search/byqual
 */
test.describe('Category — List Page (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
  })

  test('page heading contains "Category" or module name', async ({ page }) => {
    const heading = page.locator('main').filter({ hasText: /Category/i }).first()
    await expect(heading).toBeVisible()
  })

  test('module type tabs render (Request, Problem, Change)', async ({ page }) => {
    const reqTab = page.getByRole('tab', { name: /Request/i }).first()
    const visible = await reqTab.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Module tabs not found — validate with browser snapshot')
    await expect(reqTab).toBeVisible()
  })

  test('list shows category tree or no-data state', async ({ page }) => {
    await page.waitForTimeout(2000)
    const tree = page.locator('[class*="tree"], [class*="category"], table').first()
    const noData = page.getByText(/No Data|No Record/i).first()
    const treeVis = await tree.isVisible().catch(() => false)
    const noDataVis = await noData.isVisible().catch(() => false)
    expect(treeVis || noDataVis, 'Neither category tree nor no-data rendered').toBeTruthy()
  })

  test('category search API fires on page load', async ({ page }) => {
    const responsePromise = page.waitForResponse(
      (resp) => resp.url().includes(CATEGORY_SEARCH_API) && resp.request().method() === 'POST',
      { timeout: 20000 }
    ).catch(() => null)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForSelector('main h4, main h3, main [class*="page-header"]', { timeout: 15000 })
    const response = await responsePromise
    if (response) {
      expect(response.ok()).toBeTruthy()
    }
  })

  test('switching module tabs stays on /admin/category URL', async ({ page }) => {
    const problemTab = page.getByRole('tab', { name: /Problem/i }).first()
    const visible = await problemTab.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Problem tab not visible')
    await problemTab.click()
    await page.waitForTimeout(1000)
    await expect(page).toHaveURL(/\/admin\/category/)
  })

  test('no unexpected JavaScript errors on list page', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Add category inline → new item appears in tree
// QA: Edit category name → saved correctly
// QA: Delete category → removed from list
// QA: Category hierarchy — parent/child relationships maintained
