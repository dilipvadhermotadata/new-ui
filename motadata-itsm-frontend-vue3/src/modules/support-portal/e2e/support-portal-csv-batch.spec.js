import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, CSV_BATCH_API } from './support-portal.fixture'

/**
 * CSV IMPORT BATCH LIST (GAP-FILL) — Dev Owned
 * Route: /support-portal/import-csv-batch/:moduleName  (e.g. /request)
 * MCP-confirmed (live browser_snapshot):
 *   header "Request Batches", buttons "Import Batch" + "Refresh" + "Back",
 *   batch table (columns Batch Number ... Actions), empty → "No Data Found"
 *   API: POST /cportal/{module}/batch/search/byqual
 */
test.describe('Support Portal (gaps) — CSV Import Batch list (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page, 'import-csv-batch/request')
  })

  test('Import Batch button is visible', async ({ page }) => {
    await expect(page.getByRole('button', { name: /^Import Batch$/i }).first()).toBeVisible()
  })

  test('Refresh and Back controls are present', async ({ page }) => {
    await expect(page.getByRole('button', { name: /^Refresh$/i }).first()).toBeVisible()
    await expect(page.getByRole('button', { name: /^Back$/i }).first()).toBeVisible()
  })

  test('batch list renders a table or an explicit no-data state', async ({ page }) => {
    await page.waitForTimeout(1500)
    const table = page.locator('table').first()
    const noData = page.getByText('No Data Found', { exact: false }).first()
    const tableVis = await table.isVisible().catch(() => false)
    const noDataVis = await noData.isVisible().catch(() => false)
    expect(tableVis || noDataVis, 'Neither a batch table nor a no-data state rendered').toBeTruthy()
  })

  test('batch search API fires and returns 200 (on reload)', async ({ page }) => {
    const responsePromise = page.waitForResponse(
      (resp) => resp.url().includes(CSV_BATCH_API) && resp.request().method() === 'POST',
      { timeout: 20000 }
    ).catch(() => null)
    await page.reload({ waitUntil: 'domcontentloaded' })
    const response = await responsePromise
    expect(response, 'CSV batch search API did not fire').not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  test('page has no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page, 'import-csv-batch/request'))
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Import Batch → upload CSV → batch appears in list with correct counts
// QA: Batch detail → success/failed record breakdown is accurate
// QA: Each module's batch list shows only that module's batches
