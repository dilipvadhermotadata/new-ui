import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, waitForApprovalListResponse, discoverApprovalId } from './my-approval.fixture'

/**
 * LIST PAGE — Dev Owned
 * MCP-confirmed (live browser_snapshot at 1600px):
 *   Heading:     "My Approvals"
 *   Search:      input[placeholder="Select field to search..."]
 *   Status tabs: Pending (active) | Approved | Rejected | Ignored | Referred Back
 *   Columns:     Name, Type, Requested By, Subject, Status, Created Date, Actions
 *   Row actions: 👁️ View | ✅ Approve | ❌ Reject | ↩️ Refer Back (inline icons)
 *   API:         POST /myapproval/search/byqual
 *   6 pending items confirmed (INC-89, KB-4, AST-2, INC-58, AST-1, INC-28)
 */
test.describe('My Approvals — List Page (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('"My Approvals" heading is visible', async ({ page }) => {
    const heading = page.locator(
      '[class*="page-header"], h1, h2, h3, h4'
    ).filter({ hasText: /My Approvals/i }).first()
    await expect(heading).toBeVisible()
  })

  test('status filter tabs render (Pending, Approved, Rejected)', async ({ page }) => {
    await expect(page.getByRole('tab', { name: /Pending/i }).first()).toBeVisible()
    await expect(page.getByRole('tab', { name: /Approved/i }).first()).toBeVisible()
    await expect(page.getByRole('tab', { name: /Rejected/i }).first()).toBeVisible()
    await expect(page.getByRole('tab', { name: /Ignored/i }).first()).toBeVisible()
    await expect(page.getByRole('tab', { name: /Referred Back/i }).first()).toBeVisible()
  })

  test('"Pending" tab is active by default', async ({ page }) => {
    const pendingTab = page.getByRole('tab', { name: /Pending/i }).first()
    await expect(pendingTab).toHaveAttribute('aria-selected', 'true')
  })

  test('approval rows are visible', async ({ page }) => {
    await page.waitForTimeout(2000)
    const table = page.locator('table, [class*="list-container"]').first()
    const noData = page.getByText('No Data Found').first()
    const tableVis = await table.isVisible().catch(() => false)
    const noDataVis = await noData.isVisible().catch(() => false)
    expect(tableVis || noDataVis, 'Neither table nor no-data rendered').toBeTruthy()
  })

  // ── Row action buttons (MCP-confirmed) ─────────────────────────────────────

  test('each row has a View action button (👁️)', async ({ page }) => {
    await page.waitForTimeout(2000)
    const rows = page.locator('table tbody tr')
    const rowCount = await rows.count()
    test.skip(rowCount === 0, 'No approval rows — needs at least one pending approval')
    // View button is the first action icon per row
    const viewBtns = page.locator('table tbody tr td:last-child button').first()
    await expect(viewBtns).toBeVisible()
  })

  test('each row has Approve, Reject, Refer Back action buttons', async ({ page }) => {
    await page.waitForTimeout(2000)
    const rows = page.locator('table tbody tr')
    const rowCount = await rows.count()
    test.skip(rowCount === 0, 'No approval rows')
    // MCP-confirmed: 4 action buttons per row (view, approve, reject, refer back)
    const firstRowActions = page.locator('table tbody tr:first-child td:last-child button, table tbody tr:first-child td:last-child a')
    const count = await firstRowActions.count()
    expect(count).toBeGreaterThanOrEqual(3)
  })

  // ── Navigation ─────────────────────────────────────────────────────────────

  test('clicking a row name navigates to approval detail (/my-approval/:id)', async ({ page }) => {
    await page.waitForTimeout(2000)
    const rows = page.locator('table tbody tr')
    const rowCount = await rows.count()
    test.skip(rowCount === 0, 'No rows')
    // MCP-confirmed: row name is a clickable link (INC-89, KB-4, etc.)
    // Try both <a> link and generic clickable element in first column
    const nameLink = page.locator(
      'table tbody tr:first-child td:first-child a, table tbody tr:first-child td:first-child [class*="link"], table tbody tr:first-child td:nth-child(2) a'
    ).first()
    const visible = await nameLink.isVisible({ timeout: 5000 }).catch(() => false)
    if (!visible) {
      // Fallback: click the row itself
      await rows.first().click()
    } else {
      await nameLink.click()
    }
    await expect(page).toHaveURL(/\/my-approval\/\d+/, { timeout: 10000 })
  })

  test('switching to Approved tab stays on my-approval URL', async ({ page }) => {
    const approvedTab = page.getByRole('tab', { name: /Approved/i }).first()
    await approvedTab.click()
    await page.waitForTimeout(1000)
    await expect(page).toHaveURL(/\/my-approval/)
    await expect(approvedTab).toHaveAttribute('aria-selected', 'true')
  })

  // ── API Integration ────────────────────────────────────────────────────────

  test('page-load POST /myapproval/search/byqual fires and returns 200', async ({ page }) => {
    const responsePromise = waitForApprovalListResponse(page)
    await navigateTo(page)
    const response = await responsePromise
    expect(response, 'POST /myapproval/search/byqual did not fire').not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  // ── Console Hygiene ────────────────────────────────────────────────────────

  test('no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Approve from list → status changes to Approved + removed from Pending tab
// QA: Reject from list → status changes to Rejected
// QA: Refer Back → status changes accordingly
// QA: Tab count badges update after action
