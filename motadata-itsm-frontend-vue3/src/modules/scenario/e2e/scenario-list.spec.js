import { test, expect } from '@playwright/test'
import { navigateTo, waitForListApiResponse } from './scenario.fixture'

/**
 * LIST — Dev Owned
 * Code-confirmed:
 *   Heading:  h4 "Scenario"
 *   Search:   input (id: search-box)
 *   Button:   "Create Scenario" (id: create-scenario-btn)
 *   API:      POST {module}/scenario/search/byqual
 */
test.describe('Scenario — List (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
  })

  // ── Page structure ─────────────────────────────────────────────────────────

  test('h4 "Scenario" heading is visible', async ({ page }) => {
    const heading = page.locator('h4').filter({ hasText: /Scenario/i }).first()
    await expect(heading).toBeVisible()
  })

  test('"Create Scenario" button is visible and enabled', async ({ page }) => {
    const btn = page.locator('#create-scenario-btn').first()
    await expect(btn).toBeVisible()
    await expect(btn).toBeEnabled()
  })

  test('search box is visible', async ({ page }) => {
    const searchBox = page.locator('#search-box').first()
    await expect(searchBox).toBeVisible()
    await expect(searchBox).toBeEnabled()
  })

  test('table or no-data state renders', async ({ page }) => {
    await page.waitForTimeout(1000)
    const table = page.locator('table').first()
    const noData = page.getByRole('heading', { name: /No Data Found/i }).first()
    const tableVisible = await table.isVisible().catch(() => false)
    const noDataVisible = await noData.isVisible().catch(() => false)
    expect(tableVisible || noDataVisible, 'Neither table nor no-data rendered').toBeTruthy()
  })

  // ── Navigation ─────────────────────────────────────────────────────────────

  test('clicking "Create Scenario" navigates to create form', async ({ page }) => {
    const btn = page.locator('#create-scenario-btn').first()
    await btn.click()
    await page.waitForTimeout(1000)
    await expect(page).toHaveURL(/\/admin\/scenario\/create/)
  })

  // ── API Integration ────────────────────────────────────────────────────────

  test('page-load fires list API and returns 200', async ({ page }) => {
    const responsePromise = waitForListApiResponse(page)
    await navigateTo(page)
    const response = await responsePromise
    expect(response, 'POST scenario/search/byqual API did not fire').not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Search filters list by name
// QA: Module filter tab shows scenarios for that module only
// QA: Create scenario → appears in list
// QA: Delete scenario → confirm → removed from list
// QA: Enable/disable toggle → state persists on reload
