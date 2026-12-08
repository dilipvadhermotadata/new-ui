import { test, expect } from '@playwright/test'
import { navigateTo, USER_GROUPS_URL, USER_GROUPS_CREATE_URL } from './fixture'

/**
 * ACCESS CONTROL — Dev Owned
 * Admin module — all routes require authentication.
 */
test.describe('User Groups — Access Control (Authenticated)', () => {
  test('authenticated user can access user groups list', async ({ page }) => {
    await navigateTo(page)
    await expect(page).toHaveURL(/\/admin\/user-groups\/technician/)
    expect(page.url()).not.toContain('/login')
  })

  test('authenticated user can access user groups create', async ({ page }) => {
    await page.goto(USER_GROUPS_CREATE_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    await expect(page).toHaveURL(/\/admin\/user-groups\/technician\/create/)
    expect(page.url()).not.toContain('/login')
  })

  test('page content is accessible (not blank) for authenticated user', async ({ page }) => {
    await navigateTo(page)
    const main = page.locator('main, #app')
    await expect(main).toBeVisible()
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Guest (no storageState) navigates to /admin/user-groups/technician → redirect to /login
// QA: Guest navigates to /admin/user-groups/technician/create → redirect to /login
// QA: Guest navigates to /admin/user-groups/technician/123 → redirect to /login
