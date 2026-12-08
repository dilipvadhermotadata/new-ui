import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, CSV_BATCH_URL, CSV_BATCH_ASSET_URL } from './import-csv-batch.fixture'

/**
 * SMOKE TESTS — Dev Owned
 * CSV Batch module: /csv-batch/:moduleName (standalone, not under /admin)
 */
test.describe('Import CSV Batch — Smoke (Authenticated)', () => {
  test('request batch list page loads at correct URL', async ({ page }) => {
    await navigateTo(page, 'request')
    await expect(page).toHaveURL(/\/csv-batch\/request/)
  })

  test('request batch list page main renders real content', async ({ page }) => {
    await navigateTo(page, 'request')
    const content = await page.locator('main').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('request batch list page has no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page, 'request'))
  })

  test('browser refresh on request batch page stays at correct URL', async ({ page }) => {
    await navigateTo(page, 'request')
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    await expect(page).toHaveURL(/\/csv-batch\/request/)
  })

  test('asset batch list page loads at correct URL', async ({ page }) => {
    await page.goto(CSV_BATCH_ASSET_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForSelector('main', { timeout: 20000 })
    await expect(page).toHaveURL(/\/csv-batch\/asset/)
  })

  test('asset batch list page has no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, async () => {
      await page.goto(CSV_BATCH_ASSET_URL, { waitUntil: 'domcontentloaded' })
      await page.waitForTimeout(2000)
    })
  })

  test('browser refresh on asset batch page stays at correct URL', async ({ page }) => {
    await page.goto(CSV_BATCH_ASSET_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    await expect(page).toHaveURL(/\/csv-batch\/asset/)
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Import CSV file → verify batch appears in list with correct status
// QA: Batch with errors → view error details in error drawer
// QA: Completed batch shows success/failure counts correctly
