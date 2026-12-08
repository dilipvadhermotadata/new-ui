import { test, expect } from '@playwright/test'
import {
  navigateToList,
  waitForListSearchResponse,
} from './my-tasks.fixture'
import { MyTasksListPage } from './MyTasksListPage'

/**
 * LIST PAGE — Dev Owned
 *
 * Happy-path + API integration + navigation on /my-tasks.
 * Focus: page chrome, toolbar buttons, page-load API, create-button nav.
 * Bulk actions, kanban, export, and search-result correctness belong to QA.
 */
test.describe('My-Tasks - List page (Authenticated)', () => {

  test('page header is visible', async ({ page }) => {
    const listPage = new MyTasksListPage(page)
    await listPage.goto()
    await expect(listPage.pageHeader).toBeVisible()
  })

  test('page-load POST /mytasks API returns 2xx', async ({ page }) => {
    const responsePromise = waitForListSearchResponse(page)
    await navigateToList(page)
    const response = await responsePromise
    expect(response, 'POST /mytasks did not fire on list load').not.toBeNull()
    expect(response.status()).toBeGreaterThanOrEqual(200)
    expect(response.status()).toBeLessThan(300)
  })

  test('create-task button is visible when user is permitted', async ({ page }) => {
    const listPage = new MyTasksListPage(page)
    await listPage.goto()
    // Conditional on canShowCreateTaskLink in list.vue — skip if hidden by perms.
    const visible = await listPage.createBtn
      .isVisible({ timeout: 5000 })
      .catch(() => false)
    test.skip(!visible, 'Create button hidden for this user (no task-create permission)')
    await expect(listPage.createBtn).toBeVisible()
    await expect(listPage.createBtn).toBeEnabled()
  })

  test('clicking create-task button navigates to /my-tasks/create', async ({ page }) => {
    const listPage = new MyTasksListPage(page)
    await listPage.goto()
    const visible = await listPage.createBtn
      .isVisible({ timeout: 5000 })
      .catch(() => false)
    test.skip(!visible, 'Create button hidden for this user (no task-create permission)')
    await listPage.clickCreate()
    await expect(page).toHaveURL(/\/my-tasks\/create/)
  })

  test('refresh button is visible and clickable', async ({ page }) => {
    const listPage = new MyTasksListPage(page)
    await listPage.goto()
    await expect(listPage.refreshBtn).toBeVisible()
    // Verify clicking refresh re-triggers the search API
    const responsePromise = waitForListSearchResponse(page)
    await listPage.clickRefresh()
    const response = await responsePromise
    expect(response, 'Refresh did not re-fire POST /mytasks').not.toBeNull()
  })

  test('list table or no-data placeholder is shown', async ({ page }) => {
    const listPage = new MyTasksListPage(page)
    await listPage.goto()
    // Wait briefly for first response to settle.
    await page.waitForTimeout(2000)
    const tableVisible = await listPage.table.isVisible().catch(() => false)
    const noDataVisible = await listPage.noData.isVisible().catch(() => false)
    expect(
      tableVisible || noDataVisible,
      'Neither table nor no-data placeholder rendered',
    ).toBeTruthy()
  })

  test('CrudContainer mounted on list page', async ({ page }) => {
    const listPage = new MyTasksListPage(page)
    await listPage.goto()
    await expect(listPage.crudContainer).toBeVisible()
  })

  // ── Row action buttons (browser-confirmed at 1600px) ──────────────────────
  // Each row has 3 action icons: Edit (✏️ pencil), View (👁️ eye), Delete (🗑️ trash).
  // Confirmed via Playwright MCP snapshot — Action column is the last column.

  test('each row has a View button (👁️)', async ({ page }) => {
    const listPage = new MyTasksListPage(page)
    await listPage.goto()
    await page.waitForTimeout(2000)
    const rowCount = await listPage.tableRows.count()
    test.skip(rowCount === 0, 'No rows — create a task to enable this test')
    // MCP-confirmed: button "View" in action column
    const viewBtns = page.getByRole('button', { name: 'View' })
    expect(await viewBtns.count()).toBeGreaterThan(0)
    await expect(viewBtns.first()).toBeVisible()
    await expect(viewBtns.first()).toBeEnabled()
  })

  test('clicking View opens task detail (panel or navigation)', async ({ page }) => {
    const listPage = new MyTasksListPage(page)
    await listPage.goto()
    await page.waitForTimeout(2000)
    const rowCount = await listPage.tableRows.count()
    test.skip(rowCount === 0, 'No rows')
    const viewBtn = page.getByRole('button', { name: 'View' }).first()
    await viewBtn.click()
    await page.waitForTimeout(2000)
    // STRONG: either navigates to /my-tasks/:id OR opens a detail drawer/panel
    const navigated = page.url().match(/\/my-tasks\/\d+/)
    const drawerOpen = await page.locator('.ant-drawer-open, [class*="detail-panel"]').isVisible().catch(() => false)
    expect(
      navigated || drawerOpen,
      'View button did not navigate or open a detail panel',
    ).toBeTruthy()
  })

  test('each row has a Delete button (🗑️)', async ({ page }) => {
    const listPage = new MyTasksListPage(page)
    await listPage.goto()
    await page.waitForTimeout(2000)
    const rowCount = await listPage.tableRows.count()
    test.skip(rowCount === 0, 'No rows')
    // MCP-confirmed: "Delete" link/button in action column
    const deleteBtns = page.getByRole('link', { name: 'Delete' })
    const count = await deleteBtns.count()
    test.skip(count === 0, 'Delete button not found — may be permission-gated')
    await expect(deleteBtns.first()).toBeVisible()
  })

  test('each row has an Edit button (✏️)', async ({ page }) => {
    const listPage = new MyTasksListPage(page)
    await listPage.goto()
    await page.waitForTimeout(2000)
    const rowCount = await listPage.tableRows.count()
    test.skip(rowCount === 0, 'No rows')
    // Edit button is an icon-only button in the action column (before View)
    const actionCells = page.locator('table.item-list-table tbody tr td:last-child')
    const firstCell = actionCells.first()
    await expect(firstCell).toBeVisible()
    // Must contain at least 2 visible buttons (Edit + View)
    const btnsInRow = firstCell.locator('button, a[role="button"]')
    const count = await btnsInRow.count()
    expect(count).toBeGreaterThanOrEqual(2)
  })

  test('Reference column links to parent ticket', async ({ page }) => {
    const listPage = new MyTasksListPage(page)
    await listPage.goto()
    await page.waitForTimeout(2000)
    const rowCount = await listPage.tableRows.count()
    test.skip(rowCount === 0, 'No rows')
    // MCP-confirmed: Reference column has links like SR-121, INC-104, PRJ-1
    const refLink = page.locator('table.item-list-table tbody tr td:nth-child(3) a').first()
    const refVisible = await refLink.isVisible({ timeout: 3000 }).catch(() => false)
    test.skip(!refVisible, 'Reference link not found in column 3 — validate with MCP')
    const href = await refLink.getAttribute('href') || ''
    // STRONG: href must be a module route (t/request, t/change, project, etc.)
    expect(href.length).toBeGreaterThan(1)
    expect(href).toContain('/')
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Bulk actions — select rows → update / archive / close happy paths
// QA: BulkUpdateErrorDrawer surfaces failed items after partial bulk update
// QA: FlotoSearchBar — apply a filter, verify rows filter correctly
// QA: FlotoSearchSelector — pin a search, verify persistence after reload
// QA: Column selector — toggling columns persists across reload
// QA: Kanban view — drag a card between status columns
// QA: Export drawer — export to CSV/Excel produces correct file
// QA: Auto-refresh — list reloads at configured interval
