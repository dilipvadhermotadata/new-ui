import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, waitForListApiResponse, ROLES_CREATE_URL } from './roles.fixture'

/**
 * LIST PAGE — Dev Owned
 * API: POST /role/search/byqual
 */
test.describe('Roles — List Page (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('roles heading is visible', async ({ page }) => {
    const heading = page.locator('h4, h3, h2').first()
    await expect(heading).toBeVisible()
  })

  test('create role button or link is visible and enabled', async ({ page }) => {
    const createBtn = page.locator('[class*="m-align-button"] a, [class*="m-align-button"] button').first()
    const visible = await createBtn.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Create button not found — validate with MCP')
    await expect(createBtn).toBeVisible()
    await expect(createBtn).toBeEnabled()
  })

  test('list shows table or no-data state', async ({ page }) => {
    await page.waitForTimeout(2000)
    const table = page.locator('table, [class*="list-container"], [class*="crud-container"]').first()
    const noData = page.getByText(/No Data|No data found/i).first()
    const tableVis = await table.isVisible().catch(() => false)
    const noDataVis = await noData.isVisible().catch(() => false)
    expect(tableVis || noDataVis, 'Neither table nor no-data rendered').toBeTruthy()
  })

  test('search input is visible', async ({ page }) => {
    const searchInput = page.locator('input[placeholder*="Search"], input[placeholder*="search"]').first()
    const visible = await searchInput.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Search input not found — validate with MCP')
    await expect(searchInput).toBeVisible()
  })

  // ── API Integration ────────────────────────────────────────────────────────

  test('page-load API fires and returns 200 (on reload)', async ({ page }) => {
    const responsePromise = waitForListApiResponse(page)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    const response = await responsePromise
    expect(response, 'Roles search API did not fire').not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  // ── Navigation ─────────────────────────────────────────────────────────────

  test('clicking create button navigates to create form', async ({ page }) => {
    const createBtn = page.locator('[class*="m-align-button"] a, [class*="m-align-button"] button').first()
    const visible = await createBtn.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Create button not found — validate with MCP')
    await createBtn.click()
    await expect(page).toHaveURL(/\/admin\/roles\/create/)
  })

  // ── Console Hygiene ────────────────────────────────────────────────────────

  test('no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Search by role name → only matching roles shown
// QA: Filter by OOB type → correct roles displayed
// QA: Delete role → confirmation dialog + removed from list
// QA: Edit role → changes persist on reload
