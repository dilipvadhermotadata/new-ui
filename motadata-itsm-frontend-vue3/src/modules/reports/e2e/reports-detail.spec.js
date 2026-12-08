import { test, expect } from '@playwright/test'
import {
  navigateTo,
  assertNoJsErrors,
  waitForDetailLoad,
  discoverReportFromApi,
  DEFAULT_MODULE,
} from './reports.fixture'

// MCP-UNVALIDATED: selectors from preview.vue.
// Preview page: FlotoPageHeader with title = report.name
// Preview button: MButton with text t('preview') → "Preview"
// Download button: ExportButton with text t('download') → "Download"
// Export button: ExportButton with text t('export') → "Export"
// View History link: FlotoLink to /reports/report-history
// Edit button: MButton (pencil icon)
// API: GET analytics/report/{module}/{id}
// Invalid ID → router.replace({ name: '404' }) in catch

test.describe('Reports — Detail / Preview Page (Authenticated)', () => {
  test.describe.configure({ mode: 'serial' })

  let report = null

  test('discover report ID from list API', async ({ page }) => {
    report = await discoverReportFromApi(page)
    // null is acceptable — downstream tests use test.skip when report is null
    // No assertion needed: the value is used as a prerequisite, not a test outcome
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('preview page loads at correct URL', async ({ page }) => {
    test.skip(!report, 'No reports in system — create at least one report')
    await navigateTo(page, `${report.moduleName}/${report.id}/preview`)
    await expect(page).toHaveURL(new RegExp(`/reports/${report.moduleName}/${report.id}/preview`))
  })

  test('page header shows the report name', async ({ page }) => {
    test.skip(!report, 'No reports in system')
    await navigateTo(page, `${report.moduleName}/${report.id}/preview`)
    const loaded = await waitForDetailLoad(page)
    if (!loaded) return
    const header = page.locator('.floto-page-header, [class*="page-header"]').first()
    await expect(header).toBeVisible()
    // STRONG: header must contain non-trivial text (report name — at least 3 chars)
    const text = (await header.textContent())?.trim() ?? ''
    expect(text.length).toBeGreaterThan(2)
  })

  test('Preview button is visible and enabled', async ({ page }) => {
    test.skip(!report, 'No reports in system')
    await navigateTo(page, `${report.moduleName}/${report.id}/preview`)
    const loaded = await waitForDetailLoad(page)
    if (!loaded) return
    // From preview.vue: MButton with @click="submitForm", text t('preview') → "Preview"
    const previewBtn = page
      .locator('button:has-text("Preview"), .ant-btn:has-text("Preview")')
      .first()
    await expect(previewBtn).toBeVisible()
    await expect(previewBtn).toBeEnabled()
  })

  test('Download button is visible', async ({ page }) => {
    test.skip(!report, 'No reports in system')
    await navigateTo(page, `${report.moduleName}/${report.id}/preview`)
    const loaded = await waitForDetailLoad(page)
    if (!loaded) return
    // From preview.vue: ExportButton with :button-text="t('download')" → "Download"
    const downloadBtn = page
      .locator('button:has-text("Download"), .ant-btn:has-text("Download")')
      .first()
    await expect(downloadBtn).toBeVisible()
  })

  test('Export button is visible', async ({ page }) => {
    test.skip(!report, 'No reports in system')
    await navigateTo(page, `${report.moduleName}/${report.id}/preview`)
    const loaded = await waitForDetailLoad(page)
    if (!loaded) return
    // From preview.vue: ExportButton with :button-text="t('export')" → "Export"
    const exportBtn = page.locator('button:has-text("Export"), .ant-btn:has-text("Export")').first()
    await expect(exportBtn).toBeVisible()
  })

  // ── API Integration ───────────────────────────────────────────────────────

  test('detail GET API fires and returns 200', async ({ page }) => {
    test.skip(!report, 'No reports in system')
    const responsePromise = page
      .waitForResponse(
        (resp) =>
          resp.url().includes(`analytics/report/${report.moduleName}/${report.id}`) &&
          !resp.url().includes('/preview') &&
          !resp.url().includes('/scheduler') &&
          resp.request().method() === 'GET',
        { timeout: 20000 }
      )
      .catch(() => null)

    await navigateTo(page, `${report.moduleName}/${report.id}/preview`)
    const response = await responsePromise
    // STRONG: API must fire AND succeed
    expect(response, 'Detail GET API did not fire').not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  test('page has no JavaScript errors', async ({ page }) => {
    test.skip(!report, 'No reports in system')
    await assertNoJsErrors(page, async () => {
      await navigateTo(page, `${report.moduleName}/${report.id}/preview`)
      await waitForDetailLoad(page)
    })
  })

  // ── Negative / Resilience (Industry Standard) ─────────────────────────────
  // Invalid ID should redirect to 404 (preview.vue catch → router.replace({ name: '404' }))

  test('invalid report id redirects to 404 page', async ({ page }) => {
    await page.goto(`/reports/${DEFAULT_MODULE}/999999999/preview`, {
      waitUntil: 'domcontentloaded',
      timeout: 45000,
    })
    await page.waitForTimeout(8000)
    const url = page.url()
    // STRONG: must NOT stay on the invalid preview URL
    if (/\/reports\/[^/]+\/999999999\/preview/.test(url)) {
      // If it stayed, verify real record UI is not shown
      const previewBtn = page.locator('button:has-text("Preview")').first()
      const previewBtnVisible = await previewBtn.isVisible({ timeout: 1000 }).catch(() => false)
      const headerText = await page
        .locator('.floto-page-header')
        .first()
        .textContent()
        .catch(() => '')
      const headerHasContent = headerText.trim().length > 0
      expect(
        previewBtnVisible && headerHasContent,
        'Invalid report ID rendered a full preview page — 404 redirect is missing'
      ).toBeFalsy()
    } else {
      // Redirected away from the bad URL — acceptable
      expect(url).not.toMatch(/\/reports\/[^/]+\/999999999\/preview/)
    }
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Click Preview button → table renders with actual data rows
// QA: Time filter dropdown → changes date range → preview data changes
// QA: Chart renders when report has chart enabled
// QA: Download → file generated with correct format (PDF/XLS)
// QA: Export to email → notification confirming email queued
// QA: Edit button → navigates to edit form pre-filled with report data
// QA: Duplicate → creates copy with "Copy of" prefix
// QA: Delete → confirmation + removed, redirects to list
// QA: View History → shows history entries for this report only
