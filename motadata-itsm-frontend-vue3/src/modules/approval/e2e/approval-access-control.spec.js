import { test, expect } from '@playwright/test'
import { navigateTo, APPROVAL_CREATE_URL } from './approval.fixture'

/**
 * ACCESS CONTROL — Dev Owned
 * Admin module — all routes require authentication.
 */

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Non-admin technician cannot access /admin/approval-workflow routes

test.describe('Approval Workflow — Access Control (Authenticated)', () => {
  test('authenticated user can access approval-workflow list', async ({ page }) => {
    await navigateTo(page)
    await expect(page).toHaveURL(/\/admin\/approval-workflow/)
    expect(page.url()).not.toContain('/login')
  })

  test('authenticated user can access approval-workflow create', async ({ page }) => {
    await page.goto(APPROVAL_CREATE_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    await expect(page).toHaveURL(/\/admin\/approval-workflow\/create/)
    expect(page.url()).not.toContain('/login')
  })

  test('page content is accessible (not blank) for authenticated user', async ({ page }) => {
    await navigateTo(page)
    const main = page.locator('main')
    await expect(main).toBeVisible()
  })
})
