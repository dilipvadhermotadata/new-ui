import { test, expect } from '@playwright/test'
import { navigateTo, SUPPORT_CONSOLE_URL } from './fixture'

/**
 * ACCESS CONTROL — Dev Owned
 * Admin module — route requires authentication.
 */
test.describe('Support Console — Access Control (Authenticated)', () => {
  test('authenticated user can access support console', async ({ page }) => {
    await navigateTo(page)
    await expect(page).toHaveURL(/\/admin\/support-console/)
    expect(page.url()).not.toContain('/login')
  })

  test('page content is accessible (not blank) for authenticated user', async ({ page }) => {
    await navigateTo(page)
    const main = page.locator('main, #app')
    await expect(main).toBeVisible()
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Guest (no storageState) navigates to /admin/support-console → redirect to /login
// QA: Non-admin authenticated user navigates → permission denied or redirect
