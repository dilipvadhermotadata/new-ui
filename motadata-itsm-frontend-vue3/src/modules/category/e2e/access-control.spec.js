import { test, expect } from '@playwright/test'
import { navigateTo, CATEGORY_URL } from './fixture'

/**
 * ACCESS CONTROL — Dev Owned
 * Admin module — all routes require authentication.
 */
test.describe('Category — Access Control (Authenticated)', () => {
  test('authenticated user can access category list', async ({ page }) => {
    await navigateTo(page)
    await expect(page).toHaveURL(/\/admin\/category/)
    expect(page.url()).not.toContain('/login')
  })

  test('category list does not redirect to login when authenticated', async ({ page }) => {
    await page.goto(CATEGORY_URL, { waitUntil: 'domcontentloaded' })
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
// QA: Guest (no storageState) navigates to /admin/category → redirected to /login
// QA: Non-admin technician cannot access /admin/category routes
