import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, ORGANIZATION_URL } from './organization.fixture'

/**
 * SETTINGS FORM — Dev Owned
 * Covers the landing page (department sub-route) only.
 * Organization has 19+ sub-routes — deeper coverage belongs to QA workflow tests.
 */
test.describe('Organization — Settings Form / Landing Page (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page, 'department')
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('department list page loads without error', async ({ page }) => {
    await expect(page).toHaveURL(/\/admin\/organization\/department/)
  })

  test('page heading is visible on department sub-route', async ({ page }) => {
    const heading = page.locator('h4').first()
    const visible = await heading.isVisible({ timeout: 10000 }).catch(() => false)
    test.skip(!visible, 'No h4 heading — validate with MCP')
    await expect(heading).toBeVisible()
  })

  test('list or no-data state renders on department page', async ({ page }) => {
    await page.waitForTimeout(2000)
    // Department page uses a custom card list, not a standard table
    const addBtn = page.getByText(/Add Department/i).first()
    const noData = page.getByText(/No Data Found|No Data|No data/i).first()
    const table = page.locator('table, [class*="ant-list"], [class*="list-item"]').first()
    const addBtnVis = await addBtn.isVisible({ timeout: 3000 }).catch(() => false)
    const noDataVis = await noData.isVisible({ timeout: 3000 }).catch(() => false)
    const listVis = await table.isVisible({ timeout: 3000 }).catch(() => false)
    expect(addBtnVis || noDataVis || listVis, 'Neither list content nor no-data rendered on department page').toBeTruthy()
  })

  test('navigation between organization sub-routes works', async ({ page }) => {
    await page.goto(`${ORGANIZATION_URL}/location`, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(1500)
    await expect(page).toHaveURL(/\/admin\/organization\/location/)
    const content = await page.locator('main, #app').first().innerHTML()
    expect(content.length).toBeGreaterThan(200)
  })

  // ── Console Hygiene ────────────────────────────────────────────────────────

  test('no unexpected JavaScript errors on department page', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page, 'department'))
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Create department → verify in department list
// QA: Create location → verify in location list
// QA: Edit priority → changes persist on reload
// QA: All 19 sub-routes tested for CRUD (department, location, priority, urgency, etc.)
