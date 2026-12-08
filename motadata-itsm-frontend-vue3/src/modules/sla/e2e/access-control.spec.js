import { test, expect } from '@playwright/test'
import { navigateTo, SLA_URL, SLA_CREATE_URL } from './fixture'

/**
 * ACCESS CONTROL — Dev Owned
 * Admin module — all routes require authentication.
 */
test.describe('SLA — Access Control (Authenticated)', () => {
  test('authenticated user can access SLA list', async ({ page }) => {
    await navigateTo(page)
    await expect(page).toHaveURL(/\/admin\/sla/)
    expect(page.url()).not.toContain('/login')
  })

  test('authenticated user can access SLA create', async ({ page }) => {
    await page.goto(SLA_CREATE_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    await expect(page).toHaveURL(/\/admin\/sla\/create/)
    expect(page.url()).not.toContain('/login')
  })

  test('page content is accessible (not blank) for authenticated user', async ({ page }) => {
    await navigateTo(page)
    const main = page.locator('main')
    await expect(main).toBeVisible()
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Guest (no storageState) navigates to /admin/sla → redirected to /login
// QA: Non-admin technician cannot access /admin/sla routes
