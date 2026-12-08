import { test, expect } from '@playwright/test'
import { navigateTo, waitForListApiResponse } from './auto-ticket-create.fixture'

/**
 * LIST — Dev Owned
 * Code-confirmed:
 *   Heading:  h4 "Incident Schedules"
 *   Button:   "Create Incident Schedule" (id: create-incident-schedule-btn)
 *   API:      POST /request/autoticketcreate/search/byqual
 */
test.describe('Auto Ticket Create — List (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
  })

  // ── Page structure ─────────────────────────────────────────────────────────

  test('h4 "Incident Schedules" heading is visible', async ({ page }) => {
    const heading = page.locator('h4').filter({ hasText: /Incident Schedules/i }).first()
    await expect(heading).toBeVisible()
  })

  test('"Create Incident Schedule" button is visible and enabled', async ({ page }) => {
    const btn = page.locator('#create-incident-schedule-btn').first()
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

  // ── Navigation ─────────────────────────────────────────────────────────────

  test('clicking "Create Incident Schedule" navigates to create form', async ({ page }) => {
    const btn = page.locator('#create-incident-schedule-btn').first()
    await btn.click()
    await page.waitForTimeout(1000)
    await expect(page).toHaveURL(/\/admin\/auto-ticket-create\/create/)
  })

  // ── API Integration ────────────────────────────────────────────────────────

  test('page-load fires list API and returns 200', async ({ page }) => {
    const responsePromise = waitForListApiResponse(page)
    await navigateTo(page)
    const response = await responsePromise
    expect(response, 'POST /request/autoticketcreate/search/byqual did not fire').not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Create incident schedule → appears in list immediately
// QA: Delete incident schedule → confirm dialog → removed from list
// QA: Enable/disable toggle → state persists on reload
// QA: Row click → edit form opens with correct data
