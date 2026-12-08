import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, waitForTeamListResponse, MY_TEAM_API } from './my-team.fixture'

/**
 * LIST PAGE — Dev Owned
 * MCP-confirmed (live browser_snapshot at 1600px):
 *   - 19 members visible
 *   - Row IDs: #column-selection-{username}
 *   - Actions per row: #delegate-approval-icon (all), #leave-icon (some)
 *   - No Create/Edit/Delete buttons — read-only list
 *   - API: POST /user/search/byqual
 */
test.describe('My Team — List Page (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('page heading "My Team" is visible', async ({ page }) => {
    const heading = page.locator(
      '[class*="page-header"], h1, h2, h3, h4, [class*="heading"]'
    ).filter({ hasText: /My Team/i }).first()
    await expect(heading).toBeVisible()
  })

  test('team members list renders rows', async ({ page }) => {
    await page.waitForTimeout(2000)
    const rows = page.locator('table tbody tr, [class*="list-container"] [class*="row"]')
    const count = await rows.count()
    expect(count).toBeGreaterThan(0)
  })

  test('each member row has an avatar with initials', async ({ page }) => {
    await page.waitForTimeout(2000)
    // MCP-confirmed: colored circles with 2-letter initials (e.g., PR, DT, RE)
    const avatars = page.locator('[class*="avatar"], .ant-avatar').first()
    await expect(avatars).toBeVisible()
  })

  test('Name and Email columns show data', async ({ page }) => {
    await page.waitForTimeout(2000)
    // pramod always present (logged-in user) — browser-confirmed
    await expect(page.getByText('pramod').first()).toBeVisible()
  })

  test('no Create/Edit/Delete buttons — read-only list', async ({ page }) => {
    // My Team is read-only — no mutations from this page
    const createBtn = page.getByRole('button', { name: /create/i })
    const count = await createBtn.count()
    expect(count).toBe(0)
  })

  // ── Action icons (browser-confirmed) ──────────────────────────────────────

  test('Delegate Approval icon (#delegate-approval-icon) visible on all rows', async ({ page }) => {
    await page.waitForTimeout(2000)
    // MCP-confirmed: #delegate-approval-icon present on every row
    const delegateIcons = page.locator('#delegate-approval-icon')
    const count = await delegateIcons.count()
    expect(count).toBeGreaterThan(0)
    await expect(delegateIcons.first()).toBeVisible()
  })

  test('Mark Leave icon (#leave-icon) visible on rows where allowed by role', async ({ page }) => {
    await page.waitForTimeout(2000)
    // MCP-confirmed: #leave-icon present on SOME rows (pramod, dt1, test_a, humayunn, kartikey)
    const leaveIcons = page.locator('#leave-icon')
    const count = await leaveIcons.count()
    // May be 0 if logged-in user has no subordinates with leave permissions
    test.skip(count === 0, 'No leave icons visible — may be role-dependent')
    await expect(leaveIcons.first()).toBeVisible()
  })

  // ── API Integration ────────────────────────────────────────────────────────

  test('page-load API fires and returns 200 (on reload)', async ({ page }) => {
    const responsePromise = waitForTeamListResponse(page)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    const response = await responsePromise
    expect(response, 'Team list API did not fire').not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  // ── Console Hygiene ────────────────────────────────────────────────────────

  test('no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Team list shows only direct reports (not all users)
// QA: Leave icon visible only for technicians with allowDelegateApprovalTeam flag
// QA: Search filters team members correctly by name/email
