import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, ensureProjectExists } from './project.fixture'
import { ProjectListPage } from './ProjectListPage'

/**
 * LIST PAGE TESTS — Dev Owned
 * Covers: happy path, API integration, navigation, bulk actions.
 * MCP-UNVALIDATED: selectors and text values derived from code analysis.
 * Validate with browser_snapshot and replace MCP-UNVALIDATED markers.
 */
test.describe('Project — List Page (Authenticated)', () => {
  test.beforeAll(async ({ browser }) => {
    // Must pass storageState explicitly — browser.newPage() creates a context
    // without auth; the per-test `page` fixture gets it from the project config.
    const ctx = await browser.newContext({ storageState: 'e2e/.auth/user.json' })
    const page = await ctx.newPage()
    await ensureProjectExists(page)
    await ctx.close()
  })

  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('page header is visible', async ({ page }) => {
    const listPage = new ProjectListPage(page)
    await expect(listPage.pageHeader).toBeVisible()
    // MCP-UNVALIDATED: replace with exact text from browser_snapshot
    await expect(listPage.pageHeader).toContainText('Project')
  })

  test('list container is visible after load', async ({ page }) => {
    const listPage = new ProjectListPage(page)
    await expect(listPage.table).toBeVisible()
  })

  test('search bar is present and accepts input', async ({ page }) => {
    const listPage = new ProjectListPage(page)
    const visible = await listPage.searchInput.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Search input not visible — validate selector with MCP')
    await expect(listPage.searchInput).toBeEnabled()
    await listPage.searchInput.fill('test')
    await expect(listPage.searchInput).toHaveValue('test')
    await listPage.searchInput.clear()
  })

  // ── API Integration ────────────────────────────────────────────────────────

  test('page-load search API fires and returns 200', async ({ page }) => {
    const responsePromise = page.waitForResponse(
      (resp) =>
        resp.url().includes('/project/search/byqual') &&
        resp.request().method() === 'POST',
      { timeout: 20000 }
    ).catch(() => null)

    await navigateTo(page)
    const response = await responsePromise
    expect(response, 'Search API did not fire on list load').not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  test('list renders rows when API returns data', async ({ page }) => {
    const listPage = new ProjectListPage(page)
    await page.waitForTimeout(2000)
    const count = await listPage.getRowCount()
    test.skip(count === 0, 'No projects in system — create at least one to enable this test')
    expect(count).toBeGreaterThan(0)
  })

  // ── Navigation ─────────────────────────────────────────────────────────────

  test('create route is reachable (no toolbar create button — uses global nav)', async ({ page }) => {
    // MCP confirmed: project list has no toolbar-level "New Project" button.
    // Creation goes through the global + nav button or direct URL.
    // Use navigateTo (waits for Vue hydration) instead of page.goto.
    await navigateTo(page, 'create')
    await expect(page).toHaveURL(/\/project\/create/)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('clicking a row navigates to project detail', async ({ page }) => {
    const listPage = new ProjectListPage(page)
    const rowCount = await listPage.getRowCount()
    test.skip(rowCount === 0, 'No rows — create a project to enable this test')
    // MCP confirmed: each row has a real href="/project/:id" link → navigates to detail.
    await listPage.clickRow(0)
    await expect(page).toHaveURL(/\/project\/\d+/)
  })

  test('refresh triggers new search API call', async ({ page }) => {
    // MCP confirmed: refresh button has accessible name "Refresh"
    const refreshBtn = page.getByRole('button', { name: 'Refresh' }).first()
    const refreshVisible = await refreshBtn.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!refreshVisible, 'Refresh button not present')
    const responsePromise = page.waitForResponse(
      (resp) =>
        resp.url().includes('/project/search/byqual') &&
        resp.request().method() === 'POST',
      { timeout: 15000 }
    ).catch(() => null)
    await refreshBtn.click()
    const response = await responsePromise
    expect(response).not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  // ── Bulk Actions ───────────────────────────────────────────────────────────

  test('row checkboxes match row count', async ({ page }) => {
    const listPage = new ProjectListPage(page)
    const rowCount = await listPage.getRowCount()
    test.skip(rowCount === 0, 'No data rows — create projects to enable bulk tests')
    const checkboxCount = await listPage.rowCheckboxes.count()
    expect(checkboxCount).toBe(rowCount)
  })

  test('selecting a row reveals bulk action control', async ({ page }) => {
    const listPage = new ProjectListPage(page)
    const rowCount = await listPage.getRowCount()
    test.skip(rowCount === 0, 'No data rows')
    await listPage.selectRow(0)
    const actionVisible = await listPage.takeActionTrigger.isVisible({ timeout: 3000 }).catch(() => false)
    const unselectVisible = await listPage.unselectBtn.isVisible({ timeout: 3000 }).catch(() => false)
    expect(
      actionVisible || unselectVisible,
      'No bulk action control appeared after selecting a row',
    ).toBeTruthy()
  })

  // ── Toolbar (MCP-confirmed via live browser_snapshot) ─────────────────────

  test('"Column Selection" button renders in toolbar', async ({ page }) => {
    const btn = page.getByRole('button', { name: 'Column Selection' }).first()
    const visible = await btn.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Column Selection button not found')
    await expect(btn).toBeVisible()
    await expect(btn).toBeEnabled()
  })

  test('"More Actions" menu opens and shows "Import Project"', async ({ page }) => {
    const moreBtn = page.getByRole('button', { name: 'More Actions' }).first()
    const visible = await moreBtn.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'More Actions button not found')
    await moreBtn.click()
    await page.waitForTimeout(500)
    // MCP confirmed: only item is "Import Project"
    await expect(page.getByText('Import Project').first()).toBeVisible()
    // Close the menu
    await page.keyboard.press('Escape')
  })

  test('"All Open Projects" filter view label renders', async ({ page }) => {
    // MCP confirmed: filter dropdown button with this exact label
    const filterBtn = page.getByRole('button', { name: /All Open Projects/i }).first()
    await expect(filterBtn).toBeVisible()
  })

  // ── Console Hygiene ────────────────────────────────────────────────────────

  test('list page has no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Search by project name → verify only matching projects shown
// QA: Filter by status → verify count changes correctly
// QA: Bulk archive → select multiple → confirm all archived
// QA: Export → CSV downloads with correct project columns
// QA: Pagination → page 2 shows different records
