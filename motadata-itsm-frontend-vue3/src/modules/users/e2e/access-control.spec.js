import { test, expect } from '@playwright/test'
import { navigateTo, USERS_URL, USERS_CREATE_URL } from './fixture'

/**
 * ACCESS CONTROL — Dev Owned
 * Admin module — all routes require authentication.
 */
test.describe('Users — Access Control (Authenticated)', () => {
  test('authenticated user can access users list', async ({ page }) => {
    await navigateTo(page)
    await expect(page).toHaveURL(/\/admin\/users\/technician/)
    expect(page.url()).not.toContain('/login')
  })

  test('authenticated user can access users create', async ({ page }) => {
    await page.goto(USERS_CREATE_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    await expect(page).toHaveURL(/\/admin\/users\/technician\/create/)
    expect(page.url()).not.toContain('/login')
  })

  test('page content is accessible (not blank) for authenticated user', async ({ page }) => {
    await navigateTo(page)
    const main = page.locator('main, #app')
    await expect(main).toBeVisible()
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Guest (no storageState) navigates to /admin/users/technician → redirect to /login
// QA: Guest navigates to /admin/users/technician/create → redirect to /login
// QA: Guest navigates to /admin/users/technician/123 → redirect to /login
