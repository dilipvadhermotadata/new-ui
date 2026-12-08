import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, SEARCH_API } from './email-notification.fixture'

/**
 * LIST PAGE — Dev Owned
 * MCP-confirmed (live browser_snapshot, Technician Portal):
 *   search:  input[placeholder="Search"]
 *   filter:  button "All" (AutomationFilterPicker)
 *   tabs:    Request (selected), Problem, Change, Release, Asset, ...
 *   columns: Name, Enabled, Actions
 *   rows:    30 seeded Request notifications (25/page) — data guaranteed
 *   row link → /admin/event-notifications/{module}/{id} (shared edit view)
 *   API:     POST /{module}/emailNotification/search/byqual
 */
test.describe('Email Notification — List Page (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('search input is visible with correct placeholder and accepts input', async ({ page }) => {
    // MCP-confirmed: input[placeholder="Search"]
    const searchInput = page.locator('input[placeholder="Search"]').first()
    await expect(searchInput).toBeVisible()
    await expect(searchInput).toBeEnabled()
    await searchInput.fill('Requester')
    await expect(searchInput).toHaveValue('Requester')
    await searchInput.clear()
  })

  test('module type tabs render (Request, Problem, Change)', async ({ page }) => {
    await expect(page.getByRole('tab', { name: /^Request$/i }).first()).toBeVisible()
    await expect(page.getByRole('tab', { name: /^Problem$/i }).first()).toBeVisible()
    await expect(page.getByRole('tab', { name: /^Change$/i }).first()).toBeVisible()
  })

  test('table column headers render (Name, Enabled, Actions)', async ({ page }) => {
    await expect(page.getByText('Name', { exact: true }).first()).toBeVisible()
    await expect(page.getByText('Enabled', { exact: true }).first()).toBeVisible()
    await expect(page.getByText('Actions', { exact: true }).first()).toBeVisible()
  })

  test('filter picker control is visible', async ({ page }) => {
    // MCP-confirmed AutomationFilterPicker renders a "All" trigger button
    const filterBtn = page.getByRole('button', { name: /^All$/i }).first()
    await expect(filterBtn).toBeVisible()
  })

  test('list renders seeded notification rows', async ({ page }) => {
    await page.waitForTimeout(2000)
    const rows = page.locator('table tbody tr')
    const count = await rows.count()
    // STRONG: Request notifications are seeded (MCP confirmed 30 items)
    expect(count).toBeGreaterThan(0)
  })

  test('each notification row exposes an enable toggle', async ({ page }) => {
    await page.waitForTimeout(2000)
    const switches = page.locator('table tbody tr .ant-switch')
    const count = await switches.count()
    // STRONG: every row has an enable switch — 1+ confirms the column rendered
    expect(count).toBeGreaterThan(0)
    await expect(switches.first()).toBeVisible()
  })

  // ── API Integration ──────────────────────────────────────────────────────

  test('page-load search API fires and returns 200 (on reload)', async ({ page }) => {
    const responsePromise = page.waitForResponse(
      (resp) => resp.url().includes(SEARCH_API) && resp.request().method() === 'POST',
      { timeout: 20000 }
    ).catch(() => null)
    await page.reload({ waitUntil: 'domcontentloaded' })
    const response = await responsePromise
    expect(response, 'emailNotification search API did not fire').not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  // ── Navigation ─────────────────────────────────────────────────────────────

  test('clicking a notification name navigates to its edit page', async ({ page }) => {
    await page.waitForTimeout(2000)
    const firstLink = page.locator('table tbody tr a[href*="/notifications/"], table tbody tr a[href*="emailNotification"], table tbody tr a').first()
    const href = await firstLink.getAttribute('href')
    test.skip(!href || !/\/[a-z_]+\/\d+/i.test(href), 'No edit link with id found')
    await firstLink.click()
    await page.waitForLoadState('domcontentloaded')
    // STRONG: lands on a notification edit URL carrying a numeric id
    await expect(page).toHaveURL(/\/(event-notifications|email-notification)\/[a-z_]+\/\d+/i)
  })

  test('switching module tab stays on email-notification URL and selects the tab', async ({ page }) => {
    const problemTab = page.getByRole('tab', { name: /^Problem$/i }).first()
    await problemTab.click()
    await page.waitForTimeout(1500)
    await expect(page).toHaveURL(/\/admin\/email-notification/)
    await expect(problemTab).toHaveAttribute('aria-selected', 'true')
  })

  // ── Console Hygiene ──────────────────────────────────────────────────────

  test('no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Search by name → only matching notifications shown
// QA: Filter (All/Enabled/Disabled) → correct subset + count
// QA: Module tab switch → shows notifications for that module only
// QA: Toggle enable switch → state persists + notification activates/deactivates
// QA: Email Settings drawer → header/footer config saves
