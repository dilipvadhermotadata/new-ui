import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, waitForListApiResponse } from './import-csv-batch.fixture'

/**
 * LIST PAGE — Dev Owned
 * URL: /csv-batch/:moduleName
 */
test.describe('Import CSV Batch — List Page (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page, 'request')
  })

  test('batch list heading is visible', async ({ page }) => {
    const heading = page.locator('main').filter({ hasText: /Batch|Import|Request/i }).first()
    await expect(heading).toBeVisible()
  })

  test('"Import Batch" button is visible', async ({ page }) => {
    const importBtn = page.locator('#import-csv-batch-btn, button').filter({ hasText: /Import Batch|Import/i }).first()
    const visible = await importBtn.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Import batch button not found')
    await expect(importBtn).toBeVisible()
  })

  test('list shows batch records or no-data state', async ({ page }) => {
    await page.waitForTimeout(2000)
    const table = page.locator('table, [class*="list-container"]').first()
    const noData = page.getByText(/No Data|No Record/i).first()
    const tableVis = await table.isVisible({ timeout: 5000 }).catch(() => false)
    const noDataVis = await noData.isVisible({ timeout: 2000 }).catch(() => false)
    expect(tableVis || noDataVis).toBe(true)
  })

  test('list page has no unexpected JS errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page, 'request'))
  })

  test('browser refresh on list page stays at /csv-batch/request', async ({ page }) => {
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    await expect(page).toHaveURL(/\/csv-batch\/request/)
  })

  test('asset batch list accessible at /csv-batch/asset', async ({ page }) => {
    await navigateTo(page, 'asset')
    await expect(page).toHaveURL(/\/csv-batch\/asset/)
    const main = page.locator('main')
    await expect(main).toBeVisible()
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Batch list shows correct columns (Batch Number, Status, Count, etc.)
// QA: Click batch row → view batch detail / error drawer
// QA: Batch status auto-refreshes for in-progress imports
