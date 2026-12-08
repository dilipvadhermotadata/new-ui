import { test, expect } from '@playwright/test'
import { navigateTo, BUSINESS_HOURS_URL, BUSINESS_HOURS_CREATE_URL } from './fixture'

/**
 * ACCESS CONTROL — Dev Owned
 * Admin module — all routes require authentication.
 */
test.describe('Business Hours — Access Control (Authenticated)', () => {
  test('authenticated user can access business-hours list', async ({ page }) => {
    await navigateTo(page)
    await expect(page).toHaveURL(/\/admin\/business-hours/)
    expect(page.url()).not.toContain('/login')
  })

  test('authenticated user can access business-hours create', async ({ page }) => {
    await page.goto(BUSINESS_HOURS_CREATE_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    await expect(page).toHaveURL(/\/admin\/business-hours\/create/)
    expect(page.url()).not.toContain('/login')
  })

  test('page content is accessible (not blank) for authenticated user', async ({ page }) => {
    await navigateTo(page)
    const main = page.locator('main')
    await expect(main).toBeVisible()
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Guest (no storageState) navigates to /admin/business-hours → redirected to /login
// QA: Non-admin technician cannot access /admin/business-hours routes
