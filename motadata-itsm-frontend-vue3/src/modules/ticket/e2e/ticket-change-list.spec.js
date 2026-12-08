import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors } from './ticket.fixture'
import { TicketListPage } from './TicketListPage'

/**
 * LIST PAGE TESTS — Dev Owned (ticket type: change)
 *
 * Change differs from request: the list toolbar has a Calendar View (NOT
 * kanban/split), compound stage-statuses, and a CHG- display-id prefix.
 * Data is confirmed in the target environment (207 changes).
 */
const TYPE = 'change'

test.describe('Ticket Change — List Page (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page, undefined, TYPE)
  })

  test('page header shows the module title', async ({ page }) => {
    const listPage = new TicketListPage(page)
    await expect(listPage.pageHeader).toBeVisible()
    await expect(listPage.pageHeader).toContainText('Changes')
  })

  test('search input is present and accepts input', async ({ page }) => {
    const listPage = new TicketListPage(page)
    const visible = await listPage.searchInput.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Search bar not present in this configuration')
    await listPage.searchInput.fill('test')
    await expect(listPage.searchInput).toHaveValue('test')
    await listPage.searchInput.clear()
  })

  test('data table renders rows', async ({ page }) => {
    const listPage = new TicketListPage(page)
    await page.waitForTimeout(2000)
    const count = await listPage.getRowCount()
    expect(count).toBeGreaterThan(0)
  })

  test('page-load search API fires and returns 200', async ({ page }) => {
    const responsePromise = page.waitForResponse(
      (resp) =>
        resp.url().includes('/change') &&
        resp.request().method() === 'POST' &&
        (resp.url().includes('search') || resp.url().includes('byqual')),
      { timeout: 20000 }
    ).catch(() => null)

    await navigateTo(page, undefined, TYPE)
    const response = await responsePromise
    expect(response).not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  test('refresh triggers a new search API call', async ({ page }) => {
    const listPage = new TicketListPage(page)
    await expect(listPage.refreshBtn).toBeVisible()

    const responsePromise = page.waitForResponse(
      (resp) =>
        resp.url().includes('/change') &&
        resp.request().method() === 'POST' &&
        (resp.url().includes('search') || resp.url().includes('byqual')),
      { timeout: 15000 }
    ).catch(() => null)

    await listPage.refresh()
    const response = await responsePromise
    expect(response).not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  test('clicking a row navigates to the detail page', async ({ page }) => {
    const listPage = new TicketListPage(page)
    const rowCount = await listPage.getRowCount()
    test.skip(rowCount === 0, 'No rows — create records to enable navigation test')
    await listPage.clickRow(0)
    await expect(page).toHaveURL(/\/t\/change\/\d+/)
  })

  test('row checkbox count matches row count', async ({ page }) => {
    const listPage = new TicketListPage(page)
    const rowCount = await listPage.getRowCount()
    test.skip(rowCount === 0, 'No data rows')
    const checkboxCount = await listPage.rowCheckboxes.count()
    expect(checkboxCount).toBe(rowCount)
  })

  // Change uses a Calendar View toggle instead of kanban/split.
  test('calendar view toggle is visible and enabled', async ({ page }) => {
    const calendarBtn = page.getByRole('button', { name: 'Calendar View' }).first()
    await expect(calendarBtn).toBeVisible()
    await expect(calendarBtn).toBeEnabled()
  })

  test('page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page, undefined, TYPE))
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Filter by change stage/risk/type → correct subset shown
// QA: Calendar view → changes appear on their scheduled dates
// QA: Bulk action executes across selected changes
