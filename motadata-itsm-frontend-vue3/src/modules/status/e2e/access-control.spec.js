import { test, expect } from '@playwright/test'
import { navigateTo, STATUS_URL } from './fixture'

/**
 * ACCESS CONTROL — Dev Owned
 * Admin module — all routes require authentication.
 */
test.describe('Status — Access Control (Authenticated)', () => {
  test('authenticated user can access status list', async ({ page }) => {
    await navigateTo(page)
    await expect(page).toHaveURL(/\/admin\/status/)
    expect(page.url()).not.toContain('/login')
  })

  test('status list does not redirect to login when authenticated', async ({ page }) => {
    await page.goto(STATUS_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    expect(page.url()).not.toContain('/login')
  })

  test('page content is accessible (not blank) for authenticated user', async ({ page }) => {
    await navigateTo(page)
    const main = page.locator('main')
    await expect(main).toBeVisible()
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Guest (no storageState) navigates to /admin/status → redirected to /login
// QA: Non-admin technician cannot access /admin/status routes
