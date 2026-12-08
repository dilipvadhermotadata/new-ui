import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, discoverReportFromApi, REPORTS_URL } from './reports.fixture'

// MCP-UNVALIDATED: browser did not render during Phase 2 — selectors derived from source code.
// Validate selectors against live app before running in CI.

test.describe('Reports — Smoke (Authenticated)', () => {
  // ── List route ────────────────────────────────────────────────────────────

  test('list page loads at correct URL', async ({ page }) => {
    await navigateTo(page)
    await expect(page).toHaveURL(/\/reports/)
  })

  test('list page #app renders real content', async ({ page }) => {
    await navigateTo(page)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('list page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })

  // ── Create route ──────────────────────────────────────────────────────────

  test('create page loads at correct URL', async ({ page }) => {
    await navigateTo(page, 'create')
    await expect(page).toHaveURL(/\/reports\/create/)
  })

  test('create page #app renders real content', async ({ page }) => {
    await navigateTo(page, 'create')
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('create page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page, 'create'))
  })

  // ── Report History route ──────────────────────────────────────────────────

  test('report-history page loads at correct URL', async ({ page }) => {
    await navigateTo(page, 'report-history')
    await expect(page).toHaveURL(/\/reports\/report-history/)
  })

  test('report-history page #app renders real content', async ({ page }) => {
    await navigateTo(page, 'report-history')
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('report-history page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page, 'report-history'))
  })

  // ── Preview route (parameterized — skip if no data) ───────────────────────

  test('preview page loads at correct URL when a record exists', async ({ page }) => {
    const report = await discoverReportFromApi(page)
    test.skip(!report, 'No reports in system — create at least one report to enable this test')
    await navigateTo(page, `${report.moduleName}/${report.id}/preview`)
    await expect(page).toHaveURL(new RegExp(`/reports/${report.moduleName}/${report.id}/preview`))
  })

  test('preview page has no JavaScript errors', async ({ page }) => {
    const report = await discoverReportFromApi(page)
    test.skip(!report, 'No reports in system')
    await assertNoJsErrors(page, () =>
      navigateTo(page, `${report.moduleName}/${report.id}/preview`)
    )
  })
})

// ── Browser Refresh — SPA Resilience ─────────────────────────────────────────
// Hard reload on every accessible route. Catches store-hydration and
// route-guard regressions that pure navigation tests miss.
test.describe('Reports — Browser Refresh (Authenticated)', () => {
  test('refreshing list page stays on list with content', async ({ page }) => {
    await navigateTo(page)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/reports/)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('refreshing create page stays on create with content', async ({ page }) => {
    await navigateTo(page, 'create')
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/reports\/create/)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('refreshing report-history page stays on history with content', async ({ page }) => {
    await navigateTo(page, 'report-history')
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/reports\/report-history/)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('refreshing preview page stays on preview URL when a record exists', async ({ page }) => {
    const report = await discoverReportFromApi(page)
    test.skip(!report, 'No reports in system')
    await navigateTo(page, `${report.moduleName}/${report.id}/preview`)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(new RegExp(`/reports/${report.moduleName}/${report.id}/preview`))
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: All module sidebar entries render for the user's licensed modules
// QA: CXO technician sees no Create/Edit/Delete actions anywhere
// QA: Report list refreshes after a new report is created
