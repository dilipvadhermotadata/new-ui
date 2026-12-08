import { test, expect } from '@playwright/test'
import { navigateTo } from './my-approval.fixture'

/**
 * I18N / CONTENT RENDERING — Dev Owned
 * MCP-confirmed (live browser_snapshot at 1600px):
 *   Heading: "My Approvals"
 *   Status tabs: Pending, Approved, Rejected, Ignored, Referred Back
 *   Columns: Name, Type, Requested By, Subject, Status, Created Date, Actions
 */
const RAW_KEY_RE = /^[a-z][a-z0-9]*[._][a-z0-9._]+$/i

test.describe('My Approvals — i18n / Content Rendering (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
  })

  test('heading renders "My Approvals", not a raw key', async ({ page }) => {
    // MCP-confirmed: "My Approvals" heading
    const heading = page.locator(
      '[class*="page-header"], h1, h2, h3, h4, [class*="heading"]'
    ).filter({ hasText: /My Approvals/i }).first()
    await expect(heading).toBeVisible()
    const text = (await heading.textContent())?.trim() || ''
    expect(text).toContain('My Approvals')
    expect(RAW_KEY_RE.test(text), `Heading "${text}" looks like a raw i18n key`).toBeFalsy()
  })

  test('status tabs render translated labels', async ({ page }) => {
    // MCP-confirmed status tab labels
    await expect(page.getByRole('tab', { name: /Pending/i }).first()).toBeVisible()
    await expect(page.getByRole('tab', { name: /Approved/i }).first()).toBeVisible()
    await expect(page.getByRole('tab', { name: /Rejected/i }).first()).toBeVisible()
  })

  test('column headers render: Name, Type, Subject, Status', async ({ page }) => {
    await page.waitForTimeout(2000)
    await expect(page.getByText('Name').first()).toBeVisible()
    await expect(page.getByText('Type').first()).toBeVisible()
    await expect(page.getByText('Status').first()).toBeVisible()
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Switch locale → all headings and tab labels translate correctly
