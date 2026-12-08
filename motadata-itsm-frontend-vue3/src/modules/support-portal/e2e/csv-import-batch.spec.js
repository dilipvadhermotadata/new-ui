import { test, expect } from '@playwright/test'
import { navigateTo, KNOWN_ERRORS } from './support-portal.fixture'

// ─────────────────────────────────────────────────────────────────────────────
// Support Portal — CSV Import BATCH LIST + STATUS coverage.
//
// EXTENDS csv-import.spec.js (which only covers route-load + empty-render +
// no-JS-errors). This file adds coverage for the batch LIST view (the table of
// import batches/jobs) and the batch STATUS column / states.
//
// The portal route /support-portal/import-csv-list renders the same
// CsvBatchList component (src/modules/import-csv-batch/views/list.vue) used by
// the admin /csv-batch/:moduleName route, so the table structure, status
// rendering and list-load API are identical.
//
// ⚠️ MCP-UNVALIDATED: dev server was down during generation. All selectors are
// code-derived from list.vue + helpers/option-map.js + import-csv-batch-api.js.
// Re-validate selectors against a live snapshot before treating as green.
// ─────────────────────────────────────────────────────────────────────────────

const PORTAL_BATCH_ROUTE = 'import-csv-list'

// Status keys + display text — source of truth: helpers/option-map.js
const STATUS_OPTIONS = [
  { key: 'pending', text: 'Pending' },
  { key: 'in_progress', text: 'In Progress' },
  { key: 'success', text: 'Success' },
  { key: 'partially_processed', text: 'Partially Processed' },
  { key: 'failed', text: 'Failed' },
]

test.describe('Support Portal - CSV Import Batch List (Authenticated)', () => {
  // ── Happy Path: the batch list table structure renders ─────────────────────
  test('batch list renders the FlotoCrudContainer table', async ({ page }) => {
    await navigateTo(page, PORTAL_BATCH_ROUTE)
    // CsvBatchList uses <FlotoCrudContainer as-table> → renders a <table>.
    const table = page.locator('table').first()
    await expect(table).toBeVisible()
  })

  test('batch list shows the import-batch action button', async ({ page }) => {
    await navigateTo(page, PORTAL_BATCH_ROUTE)
    // #import-csv-batch-btn is rendered in the page header (add-controls slot).
    const importBtn = page.locator('#import-csv-batch-btn')
    await expect(importBtn).toBeVisible()
    await expect(importBtn).toBeEnabled()
  })

  test('batch list shows the refresh button', async ({ page }) => {
    await navigateTo(page, PORTAL_BATCH_ROUTE)
    const refreshBtn = page.locator('#refresh-btn')
    await expect(refreshBtn).toBeVisible()
    await expect(refreshBtn).toBeEnabled()
  })

  test('batch list renders the batch column headers', async ({ page }) => {
    await navigateTo(page, PORTAL_BATCH_ROUTE)
    // tableColumns in list.vue defines these headers (i18n: batch_number,
    // status, total_record, etc). Match resolved English labels in the header.
    const tableText = await page.locator('table').first().innerText()
    expect(tableText).toContain('Status')
    expect(tableText).toContain('Batch Number')
    expect(tableText).toContain('Total Record')
  })

  // ── API Integration: the list-load POST fires and returns 200 ──────────────
  test('batch list fires the batch search API on load', async ({ page }) => {
    // Portal login forces moduleName=request → POST /cportal/request/batch/search/byqual
    // getCsvBatchesApi() builds `${isPortalLogin ? '/cportal' : ''}/${module}/batch/search/byqual`.
    const responsePromise = page.waitForResponse(
      (res) =>
        /\/(cportal\/)?[a-z_]+\/batch\/search\/byqual/.test(res.url()) &&
        res.request().method() === 'POST',
      { timeout: 20000 }
    )
    await navigateTo(page, PORTAL_BATCH_ROUTE)
    const response = await responsePromise
    expect(response.status()).toBe(200)
  })

  // ── Status column / states rendering ───────────────────────────────────────
  test('batch status column renders only known status labels', async ({
    page,
  }) => {
    await navigateTo(page, PORTAL_BATCH_ROUTE)
    // The status cell renders the .text from importCsvStatusOptions() matched by
    // item.status. We assert every rendered status cell text is one of the
    // known labels — guards against an unmapped/raw status leaking through.
    const statusCells = page.locator('td.text-ellipsis')
    const count = await statusCells.count()
    test.skip(count === 0, 'No table cells rendered — cannot assert status text')

    const knownLabels = STATUS_OPTIONS.map((s) => s.text)
    // Find the status-column cells: a row's status maps to a known label.
    // We verify that at least the known label set is the ONLY status vocabulary
    // present by scanning every row's status cell. Because column order is
    // fixed (Status is the 3rd column), read it via the table API.
    const rows = page.locator('table tbody tr')
    const rowCount = await rows.count()
    test.skip(rowCount === 0, 'No batch rows present — status rendering not testable')

    for (let i = 0; i < rowCount; i++) {
      // Status is the 3rd column (index 2): Batch Number, Created By, Status...
      const statusCell = rows.nth(i).locator('td').nth(2)
      const text = (await statusCell.innerText()).trim()
      if (text === '' || text === '---') continue
      expect(knownLabels).toContain(text)
    }
  })

  test('batch status maps API status keys to display text correctly', async ({
    page,
  }) => {
    // Cross-check: read the batch search API response, then for each returned
    // batch verify its status key has a corresponding display label rendered.
    const responsePromise = page.waitForResponse(
      (res) =>
        /\/(cportal\/)?[a-z_]+\/batch\/search\/byqual/.test(res.url()) &&
        res.request().method() === 'POST',
      { timeout: 20000 }
    )
    await navigateTo(page, PORTAL_BATCH_ROUTE)
    const response = await responsePromise
    const body = await response.json().catch(() => ({}))
    const list = body.objectList || []
    test.skip(list.length === 0, 'No batches returned — status mapping not testable')

    const tableText = await page.locator('table').first().innerText()
    const keyToText = Object.fromEntries(
      STATUS_OPTIONS.map((s) => [s.key, s.text])
    )
    // Every status key in the response must be a known key, and its display
    // label must appear in the rendered table.
    for (const batch of list) {
      expect(Object.keys(keyToText)).toContain(batch.status)
      expect(tableText).toContain(keyToText[batch.status])
    }
  })

  // ── No-error sanity after interaction (refresh re-fires the list API) ───────
  test('refresh re-fires the batch search API with no JS errors', async ({
    page,
  }) => {
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text())
    })
    await navigateTo(page, PORTAL_BATCH_ROUTE)

    const responsePromise = page.waitForResponse(
      (res) =>
        /\/(cportal\/)?[a-z_]+\/batch\/search\/byqual/.test(res.url()) &&
        res.request().method() === 'POST',
      { timeout: 20000 }
    )
    await page.locator('#refresh-btn').click()
    const response = await responsePromise
    expect(response.status()).toBe(200)

    const unexpected = errors.filter(
      (msg) => !KNOWN_ERRORS.some((known) => msg.includes(known))
    )
    expect(unexpected).toEqual([])
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Upload a CSV → verify a new batch row appears with status "Pending"/"In Progress"
// QA: Verify a batch transitions Pending → In Progress → Success/Failed over time
// QA: Verify successRecordCount + failedRecordCount sum equals totalCount
// QA: Verify "failed"/"partially_processed" batches expose the error/download report
// QA: Verify processing time + end date populate only after batch completes
// QA: Role/portal vs admin — confirm correct module batches are scoped per user
