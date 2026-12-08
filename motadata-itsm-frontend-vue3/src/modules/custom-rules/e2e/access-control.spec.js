import { test, expect } from '@playwright/test'
import { navigateTo, CUSTOM_RULES_URL } from './fixture'

/**
 * ACCESS CONTROL — Dev Owned
 * Admin module — all routes require authentication.
 */
test.describe('Custom Rules — Access Control (Authenticated)', () => {
  test('authenticated user can access custom-rules list', async ({ page }) => {
    await navigateTo(page)
    await expect(page).toHaveURL(/\/admin\/custom-rules/)
    expect(page.url()).not.toContain('/login')
  })

  test('custom-rules list does not redirect to login when authenticated', async ({ page }) => {
    await page.goto(CUSTOM_RULES_URL, { waitUntil: 'domcontentloaded' })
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
// QA: Guest (no storageState) navigates to /admin/custom-rules → redirected to /login
// QA: Non-admin technician cannot access /admin/custom-rules routes
