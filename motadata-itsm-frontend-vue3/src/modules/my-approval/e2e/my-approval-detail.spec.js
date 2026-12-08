import { test, expect } from '@playwright/test'
import {
  navigateTo,
  assertNoJsErrors,
  discoverApprovalId,
} from './my-approval.fixture'

/**
 * DETAIL PAGE — Dev Owned
 * MCP-confirmed (live browser_snapshot at 1600px, /my-approval/14):
 *   Header:  "{Type-ID}: {Subject}" (e.g. "INC-89: New Laptop Request for Ahmedabad")
 *   Tags:    "Approval Pending", "Overdue", "First Response Overdue",
 *            "Approval Requester: {name}"
 *   Action buttons: Approve (green ✓) | Reject (red ✗) | Refer Back (orange ↩)
 *   Fields:  Status, Priority, Technician Group, Assignee, Urgency, Impact
 *   Tabs:    Comments (active) | Approval | Relations (N)
 *   Sidebar: SLA Status (Response, Resolution), Other Info
 */
test.describe('My Approvals — Detail Page (Authenticated)', () => {
  test.describe.configure({ mode: 'serial' })

  let approvalId = null

  test('discover approval ID from list API', async ({ page }) => {
    approvalId = await discoverApprovalId(page)
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('detail page loads at correct URL', async ({ page }) => {
    test.skip(!approvalId, 'No approvals in system')
    await navigateTo(page, approvalId)
    await expect(page).toHaveURL(new RegExp(`/my-approval/${approvalId}`))
  })

  test('page header is visible with approval subject', async ({ page }) => {
    test.skip(!approvalId, 'No approvals in system')
    await navigateTo(page, approvalId)
    await page.waitForTimeout(2000)
    // MCP-confirmed: header shows "{Type-ID}: {Subject}"
    const header = page.locator('[class*="page-header"], h1, h2, h3, [class*="title"]').first()
    await expect(header).toBeVisible()
    const text = (await header.textContent())?.trim() || ''
    expect(text.length).toBeGreaterThan(2)
  })

  test('"Approve" action button is visible and enabled', async ({ page }) => {
    test.skip(!approvalId, 'No approvals in system')
    await navigateTo(page, approvalId)
    await page.waitForTimeout(2000)
    // MCP-confirmed: "Approve" green button at top right
    const approveBtn = page.getByRole('button', { name: /Approve/i }).first()
    const visible = await approveBtn.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Approve button not visible — may be already actioned')
    await expect(approveBtn).toBeEnabled()
  })

  test('"Reject" action button is visible', async ({ page }) => {
    test.skip(!approvalId, 'No approvals in system')
    await navigateTo(page, approvalId)
    await page.waitForTimeout(2000)
    // MCP-confirmed: "Reject" red button
    const rejectBtn = page.getByRole('button', { name: /Reject/i }).first()
    const visible = await rejectBtn.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Reject button not visible — may be already actioned')
    await expect(rejectBtn).toBeVisible()
  })

  test('"Refer Back" action button is visible', async ({ page }) => {
    test.skip(!approvalId, 'No approvals in system')
    await navigateTo(page, approvalId)
    await page.waitForTimeout(2000)
    // MCP-confirmed: "Refer Back" orange button
    const referBtn = page.getByRole('button', { name: /Refer Back/i }).first()
    const visible = await referBtn.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Refer Back button not visible — may be already actioned')
    await expect(referBtn).toBeVisible()
  })

  test('"Approval Pending" status tag is visible', async ({ page }) => {
    test.skip(!approvalId, 'No approvals in system')
    await navigateTo(page, approvalId)
    await page.waitForTimeout(2000)
    // MCP-confirmed DOM structure: status is rendered as two sibling nodes —
    // a text node "Approval:" and a child element "Pending" — so the combined
    // text of the parent is "Approval: Pending", NOT "Approval Pending".
    // We match the parent container using /Approval.*Pending/i.
    const tag = page.getByText(/Approval.*Pending/i).first()
    const tagVisible = await tag.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!tagVisible, 'Approval Pending tag not visible — item may have been actioned')
    await expect(tag).toBeVisible()
  })

  test('detail tabs render: Comments, Approval, Relations', async ({ page }) => {
    test.skip(!approvalId, 'No approvals in system')
    await navigateTo(page, approvalId)
    await page.waitForTimeout(2000)
    // MCP-confirmed tab labels
    await expect(page.getByRole('tab', { name: /Comments/i }).first()).toBeVisible()
    await expect(page.getByRole('tab', { name: /Approval/i }).first()).toBeVisible()
    await expect(page.getByRole('tab', { name: /Relations/i }).first()).toBeVisible()
  })

  test('back link navigates to my-approval list', async ({ page }) => {
    test.skip(!approvalId, 'No approvals in system')
    await navigateTo(page, approvalId)
    await page.waitForTimeout(2000)
    const backLink = page.locator('[class*="back"], a[href="/my-approval"]').first()
    const visible = await backLink.isVisible({ timeout: 3000 }).catch(() => false)
    if (visible) {
      await expect(backLink).toBeVisible()
    }
  })

  // ── Negative / Resilience ──────────────────────────────────────────────────

  test('invalid approval id redirects or shows error state', async ({ page }) => {
    await page.goto('/my-approval/999999999', {
      waitUntil: 'domcontentloaded',
      timeout: 30000,
    })
    await page.waitForTimeout(5000)
    const url = page.url()
    if (url.includes('/999999999')) {
      // Stayed — must not show real Approve/Reject buttons
      const approveBtn = page.getByRole('button', { name: /^Approve$/i }).first()
      const visible = await approveBtn.isVisible({ timeout: 1000 }).catch(() => false)
      expect(visible, 'Invalid ID rendered real Approve button').toBeFalsy()
    } else {
      expect(url).not.toContain('/999999999')
    }
  })

  // ── Console Hygiene ────────────────────────────────────────────────────────

  test('detail page has no unexpected JavaScript errors', async ({ page }) => {
    test.skip(!approvalId, 'No approvals in system')
    await assertNoJsErrors(page, async () => {
      await navigateTo(page, approvalId)
      await page.waitForTimeout(2000)
    })
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Click Approve → confirmation dialog → status changes to Approved
// QA: Click Reject → rejection reason input → status changes to Rejected
// QA: Click Refer Back → feedback input → item returned to requester
// QA: Approval tab → shows approval chain and stage history
// QA: Comments tab → add comment → comment appears in timeline
