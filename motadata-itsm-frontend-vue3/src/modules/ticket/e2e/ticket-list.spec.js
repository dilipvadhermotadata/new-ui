import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors } from './ticket.fixture'
import { TicketListPage } from './TicketListPage'

/**
 * LIST PAGE TESTS — Dev Owned (ticket type: request)
 *
 * Accuracy: MCP-captured text in toContainText (not just toBeVisible);
 *           test.skip for config-dependent controls (never vacuous if-guards);
 *           row-count uses >0 — the target environment has confirmed data (553).
 */
test.describe('Ticket Request — List Page (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────
  test('page header shows the module title', async ({ page }) => {
    const listPage = new TicketListPage(page)
    await expect(listPage.pageHeader).toBeVisible()
    await expect(listPage.pageHeader).toContainText('Requests')
  })

  test('search input is present and accepts input', async ({ page }) => {
    const listPage = new TicketListPage(page)
    const visible = await listPage.searchInput.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Search bar not present in this configuration')
    await expect(listPage.searchInput).toBeEnabled()
    await listPage.searchInput.fill('test')
    await expect(listPage.searchInput).toHaveValue('test')
    await listPage.searchInput.clear()
  })

  test('default saved-view filter chip is visible', async ({ page }) => {
    const listPage = new TicketListPage(page)
    // MCP-captured default chip on the request list = "Status Not In Closed"
    await expect(listPage.filterChip).toBeVisible()
  })

  test('data table renders rows', async ({ page }) => {
    const listPage = new TicketListPage(page)
    await page.waitForTimeout(2000)
    const count = await listPage.getRowCount()
    // Target environment has confirmed seed data (553 requests).
    expect(count).toBeGreaterThan(0)
  })

  // ── API Integration ───────────────────────────────────────────────────────
  test('page-load search API fires and returns 200', async ({ page }) => {
    const responsePromise = page.waitForResponse(
      (resp) =>
        resp.url().includes('/request') &&
        resp.request().method() === 'POST' &&
        (resp.url().includes('search') || resp.url().includes('byqual')),
      { timeout: 20000 }
    ).catch(() => null)

    await navigateTo(page)
    const response = await responsePromise
    expect(response).not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  test('refresh triggers a new search API call', async ({ page }) => {
    const listPage = new TicketListPage(page)
    await expect(listPage.refreshBtn).toBeVisible()

    const responsePromise = page.waitForResponse(
      (resp) =>
        resp.url().includes('/request') &&
        resp.request().method() === 'POST' &&
        (resp.url().includes('search') || resp.url().includes('byqual')),
      { timeout: 15000 }
    ).catch(() => null)

    await listPage.refresh()
    const response = await responsePromise
    expect(response).not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  // ── Navigation ────────────────────────────────────────────────────────────
  test('clicking a row navigates to the detail page', async ({ page }) => {
    const listPage = new TicketListPage(page)
    const rowCount = await listPage.getRowCount()
    test.skip(rowCount === 0, 'No rows — create records to enable navigation test')
    await listPage.clickRow(0)
    await expect(page).toHaveURL(/\/t\/request\/\d+/)
  })

  test('create entry point navigates to the create form when present', async ({ page }) => {
    const listPage = new TicketListPage(page)
    const visible = await listPage.createLink.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'No dedicated create button on the list toolbar in this configuration')
    await listPage.createLink.click()
    await page.waitForLoadState('domcontentloaded')
    await expect(page).toHaveURL(/\/t\/request\/create/)
  })

  // ── Bulk Actions ──────────────────────────────────────────────────────────
  test('row checkbox count matches row count', async ({ page }) => {
    const listPage = new TicketListPage(page)
    const rowCount = await listPage.getRowCount()
    test.skip(rowCount === 0, 'No data rows — create records to enable bulk-action tests')
    const checkboxCount = await listPage.rowCheckboxes.count()
    expect(checkboxCount).toBe(rowCount)
  })

  test('selecting a row reveals a bulk-action control', async ({ page }) => {
    const listPage = new TicketListPage(page)
    const rowCount = await listPage.getRowCount()
    test.skip(rowCount === 0, 'No data rows')
    await listPage.selectRow(0)
    const actionVisible = await listPage.takeActionTrigger.isVisible({ timeout: 3000 }).catch(() => false)
    const unselectVisible = await listPage.unselectBtn.isVisible({ timeout: 3000 }).catch(() => false)
    expect(actionVisible || unselectVisible).toBeTruthy()
  })

  // ── View toggles (presence only — behaviour lives in ticket-views.spec) ───
  test('kanban and split view toggles are visible and enabled', async ({ page }) => {
    const listPage = new TicketListPage(page)
    await expect(listPage.kanbanBtn).toBeVisible()
    await expect(listPage.kanbanBtn).toBeEnabled()
    await expect(listPage.splitViewBtn).toBeVisible()
  })

  test('page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Search by field value → only matching records shown
// QA: Filter by status/category → count changes correctly
// QA: Bulk action executes → applies to all selected rows
// QA: Export → file downloads with correct columns and data
// QA: Pagination → page 2 shows different records than page 1
// QA: Kanban drag-and-drop → moving a card changes record status
