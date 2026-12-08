import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, SEARCH_API } from './sla.fixture'
import { SlaListPage } from './SlaListPage'

/**
 * SLA — LIST PAGE TESTS (Dev Owned)
 *
 * Accuracy: real source-derived selectors (#search-box, #create-sla-btn).
 *           test.skip for license/permission-gated elements, NOT if-guards.
 *
 * List API: POST <moduleName>/slapolicy/search/byqual (fragment SEARCH_API).
 */
test.describe('SLA — List Page (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
    // Toolbar (search + create) renders after the first fetch — wait for it so
    // slow backends don't produce false skips on interactive-element tests.
    await new SlaListPage(page).waitForControls()
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('list table container is visible', async ({ page }) => {
    const listPage = new SlaListPage(page)
    await expect(listPage.table).toBeVisible()
  })

  test('search input is present and accepts input', async ({ page }) => {
    const listPage = new SlaListPage(page)
    // The search box is unconditionally rendered in the list toolbar — assert it
    // directly (no skip). beforeEach already waited for it to appear.
    await expect(listPage.searchInput).toBeVisible()
    await listPage.searchInput.fill('test')
    await expect(listPage.searchInput).toHaveValue('test')
    await listPage.searchInput.clear()
  })

  // ── API Integration ───────────────────────────────────────────────────────

  test('page-load list API call fires and returns 200', async ({ page }) => {
    const responsePromise = page.waitForResponse(
      (resp) => resp.url().includes(SEARCH_API) && resp.request().method() === 'POST',
      { timeout: 20000 }
    ).catch(() => null)

    await navigateTo(page)
    const response = await responsePromise
    expect(response, 'List search API did not fire').not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  test('search triggers a new list API call', async ({ page }) => {
    const listPage = new SlaListPage(page)
    const visible = await listPage.searchInput.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Search input not present')

    const responsePromise = page.waitForResponse(
      (resp) => resp.url().includes(SEARCH_API) && resp.request().method() === 'POST',
      { timeout: 15000 }
    ).catch(() => null)

    await listPage.search('test')
    const response = await responsePromise
    expect(response, 'Search did not trigger a list API call').not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  test('searching a no-match term cannot increase the row count', async ({ page }) => {
    const listPage = new SlaListPage(page)
    const visible = await listPage.searchInput.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Search input not present')
    const initialCount = await listPage.getRowCount()

    const responsePromise = page.waitForResponse(
      (resp) => resp.url().includes(SEARCH_API) && resp.request().method() === 'POST',
      { timeout: 15000 }
    ).catch(() => null)
    await listPage.search('zz_no_match_sla_zz')
    await responsePromise
    await page.waitForTimeout(1000)

    const filteredCount = await listPage.getRowCount()
    expect(filteredCount).toBeLessThanOrEqual(initialCount)
  })

  // ── Navigation ────────────────────────────────────────────────────────────

  test('create button is visible and navigates to the create form', async ({ page }) => {
    const listPage = new SlaListPage(page)
    const visible = await listPage.createLink.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Create button not visible — requires customSLA license/permission')
    await expect(listPage.createLink).toContainText(/SLA/i)
    await listPage.createLink.click()
    await page.waitForLoadState('domcontentloaded')
    await expect(page).toHaveURL(/\/admin\/sla\/create/)
  })

  test('clicking a row navigates to the edit/detail surface', async ({ page }) => {
    const listPage = new SlaListPage(page)
    const rowCount = await listPage.getRowCount()
    test.skip(rowCount === 0, 'No SLA rows — create records to enable navigation test')
    await listPage.clickFirstRow()
    // Edit URL carries the two route params: /admin/sla/<moduleName>/<id>.
    await expect(page).toHaveURL(/\/admin\/sla\/[a-z_]+\/\d+/i)
  })

  // ── Data state ──────────────────────────────────────────────────────────────

  test('row count matches the rendered name links', async ({ page }) => {
    const listPage = new SlaListPage(page)
    const rowCount = await listPage.getRowCount()
    test.skip(rowCount === 0, 'No SLA rows in this environment')
    // Each data row exposes exactly one name link to its edit surface.
    const linkCount = await listPage.rowLinks.count()
    expect(linkCount).toBe(rowCount)
  })

  test('page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Search by SLA name → only matching policies shown
// QA: Module tab switch (Request/Problem/Change…) → list reloads scoped data
// QA: Filter (enabled/disabled) → count changes correctly
// QA: Drag-reorder rows → order persists via bulk-update
// QA: Toggle enable switch → record enabled/disabled state persists
// QA: "SLA Setting" inline form → saved settings apply to new SLAs
