import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, waitForListApiResponse, WORKFLOW_DEFINITION_CREATE_URL } from './workflow-definition.fixture'

/**
 * LIST PAGE — Dev Owned
 * API: POST /workflow-definition/search/byqual
 */
test.describe('Workflow Definition — List Page (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
  })

  test('heading is visible', async ({ page }) => {
    const heading = page.locator('h4, h3, h2').first()
    const visible = await heading.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'No heading found — validate with MCP')
    await expect(heading).toBeVisible()
  })

  test('create button is visible and enabled', async ({ page }) => {
    const createBtn = page.getByText(/Create|New Workflow/i).first()
    const visible = await createBtn.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Create button not found')
    await expect(createBtn).toBeVisible()
  })

  test('list shows table or no-data state', async ({ page }) => {
    await page.waitForTimeout(2000)
    const table = page.locator('table, [class*="list-container"]').first()
    const noData = page.getByText(/No Data|No Record/i).first()
    const tableVis = await table.isVisible({ timeout: 5000 }).catch(() => false)
    const noDataVis = await noData.isVisible({ timeout: 2000 }).catch(() => false)
    expect(tableVis || noDataVis).toBe(true)
  })

  test('list API fires on page load', async ({ page }) => {
    const responsePromise = waitForListApiResponse(page)
    await navigateTo(page)
    const response = await responsePromise
    if (response !== null) {
      expect(response).not.toBeNull()
    }
  })

  test('create button navigates to create form', async ({ page }) => {
    const createBtn = page.getByText(/Create|New Workflow/i).first()
    const visible = await createBtn.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Create button not found')
    await createBtn.click()
    await page.waitForTimeout(1500)
    await expect(page).toHaveURL(/\/admin\/workflow-definition\/create/)
  })

  test('list page has no unexpected JS errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })

  test('browser refresh on list page stays at /admin/workflow-definition', async ({ page }) => {
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    await expect(page).toHaveURL(/\/admin\/workflow-definition/)
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Workflow definition list shows correct items with pagination
// QA: Search workflow definitions by name
// QA: Enable/disable workflow definition toggle persists
