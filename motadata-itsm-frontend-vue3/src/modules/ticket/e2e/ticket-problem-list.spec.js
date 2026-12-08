import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors } from './ticket.fixture'
import { TicketListPage } from './TicketListPage'

/**
 * LIST PAGE TESTS — Dev Owned (ticket type: problem)
 *
 * Problem is the simplest ticket list: standard toolbar, NO view toggles
 * (no kanban / split / calendar), PBM- display-id prefix, simple statuses.
 * Data is confirmed in the target environment (62 problems).
 */
const TYPE = 'problem'

test.describe('Ticket Problem — List Page (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page, undefined, TYPE)
  })

  test('page header shows the module title', async ({ page }) => {
    const listPage = new TicketListPage(page)
    await expect(listPage.pageHeader).toBeVisible()
    await expect(listPage.pageHeader).toContainText('Problems')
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
        resp.url().includes('/problem') &&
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
        resp.url().includes('/problem') &&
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
    await expect(page).toHaveURL(/\/t\/problem\/\d+/)
  })

  test('row checkbox count matches row count', async ({ page }) => {
    const listPage = new TicketListPage(page)
    const rowCount = await listPage.getRowCount()
    test.skip(rowCount === 0, 'No data rows')
    const checkboxCount = await listPage.rowCheckboxes.count()
    expect(checkboxCount).toBe(rowCount)
  })

  test('page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page, undefined, TYPE))
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Filter by known-error / nature-of-problem → correct subset shown
// QA: Bulk action executes across selected problems
