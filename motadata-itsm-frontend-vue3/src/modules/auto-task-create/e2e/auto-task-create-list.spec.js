import { test, expect } from '@playwright/test'
import { navigateTo, waitForListApiResponse, AUTO_TASK_CREATE_CREATE_URL } from './auto-task-create.fixture'

/**
 * LIST — Dev Owned
 * MCP-confirmed (live browser_snapshot at http://172.16.13.149):
 *   Heading:  h4 "Task Schedule"
 *   Button:   "Create Task Schedule"
 *   Table:    Name, Subject, Schedule Type Frequency, Next Execution Time,
 *             Last Execution Time, Enabled, Actions
 *   API:      POST /task/AutoTaskCreate/search/byqual
 */
test.describe('Auto Task Create — List (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
  })

  // ── Page structure ─────────────────────────────────────────────────────────

  test('h4 "Task Schedule" heading is visible', async ({ page }) => {
    const heading = page.locator('h4').filter({ hasText: /Task Schedule/i }).first()
    await expect(heading).toBeVisible()
  })

  test('"Create Task Schedule" button is visible and enabled', async ({ page }) => {
    const btn = page.getByRole('button', { name: /Create Task Schedule/i }).first()
    await expect(btn).toBeVisible()
    await expect(btn).toBeEnabled()
  })

  test('table or no-data state renders', async ({ page }) => {
    await page.waitForTimeout(3000)
    const table = page.locator('table').first()
    const noData = page.getByText(/No Data Found/i).first()
    const tableVisible = await table.isVisible({ timeout: 6000 }).catch(() => false)
    const noDataVisible = await noData.isVisible({ timeout: 3000 }).catch(() => false)
    expect(tableVisible || noDataVisible, 'Neither table nor no-data rendered').toBeTruthy()
  })

  // ── Table columns ──────────────────────────────────────────────────────────

  test('table has expected columns when data present', async ({ page }) => {
    const table = page.locator('table').first()
    const tableVisible = await table.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!tableVisible, 'Table not visible — no records in system')
    await expect(page.locator('table thead').getByText(/Name/i).first()).toBeVisible()
    await expect(page.locator('table thead').getByText(/Subject/i).first()).toBeVisible()
    await expect(page.locator('table thead').getByText(/Enabled/i).first()).toBeVisible()
    await expect(page.locator('table thead').getByText(/Actions/i).first()).toBeVisible()
  })

  // ── Navigation ─────────────────────────────────────────────────────────────

  test('clicking "Create Task Schedule" navigates to create form', async ({ page }) => {
    const btn = page.getByRole('button', { name: /Create Task Schedule/i }).first()
    await btn.click()
    await page.waitForTimeout(1000)
    await expect(page).toHaveURL(/\/admin\/auto-task-create\/create/)
  })

  // ── API Integration ────────────────────────────────────────────────────────

  test('page-load fires list API and returns 200', async ({ page }) => {
    const responsePromise = waitForListApiResponse(page)
    await navigateTo(page)
    const response = await responsePromise
    expect(response, 'POST /task/AutoTaskCreate/search/byqual did not fire').not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Create task schedule → appears in list immediately
// QA: Delete task schedule → confirm dialog → removed from list
// QA: Enable/disable toggle → state persists on reload
// QA: Row click → edit form opens with correct data
