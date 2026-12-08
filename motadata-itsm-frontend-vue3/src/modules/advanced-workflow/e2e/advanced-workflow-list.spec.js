import { test, expect } from '@playwright/test'
import { navigateTo, waitForListApiResponse } from './advanced-workflow.fixture'

/**
 * LIST — Dev Owned
 * Code-confirmed:
 *   Heading:  h4 "Workflow"
 *   Search:   MInput (id: search-box)
 *   Button:   "Create Workflow" (id: create-workflow-btn)
 *   API:      POST {module}/workflow/search/byqual
 */
test.describe('Advanced Workflow — List (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
  })

  // ── Page structure ─────────────────────────────────────────────────────────

  test('h4 "Workflow" heading is visible', async ({ page }) => {
    const heading = page.locator('h4').filter({ hasText: /Workflow/i }).first()
    await expect(heading).toBeVisible()
  })

  test('"Create Workflow" button is visible and enabled', async ({ page }) => {
    const btn = page.locator('#create-workflow-btn').first()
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

  test('clicking "Create Workflow" navigates to create page', async ({ page }) => {
    const btn = page.locator('#create-workflow-btn').first()
    await btn.click()
    await page.waitForTimeout(1000)
    await expect(page).toHaveURL(/\/admin\/workflow\/create/)
  })

  // ── API Integration ────────────────────────────────────────────────────────

  test('page-load fires workflow list API and returns 200', async ({ page }) => {
    const responsePromise = waitForListApiResponse(page)
    await navigateTo(page)
    const response = await responsePromise
    expect(response, 'POST workflow/search/byqual API did not fire').not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Search filters list by workflow name
// QA: Module filter shows workflows for that module only
// QA: Enable/disable workflow toggle → persists on reload
// QA: Row click → opens workflow designer with correct data
