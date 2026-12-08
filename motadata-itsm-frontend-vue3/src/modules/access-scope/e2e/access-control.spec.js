import { test, expect } from '@playwright/test'
import { navigateTo, CUSTOM_SCOPE_URL, CUSTOM_SCOPE_CREATE_URL } from './fixture'

/**
 * ACCESS CONTROL — Dev Owned
 * Admin module — all routes require authentication.
 */
test.describe('Custom Scope — Access Control (Authenticated)', () => {
  test('authenticated user can access custom scope list', async ({ page }) => {
    await navigateTo(page)
    await expect(page).toHaveURL(/\/admin\/access-scope/)
    expect(page.url()).not.toContain('/login')
  })

  test('authenticated user can access custom scope create', async ({ page }) => {
    await page.goto(CUSTOM_SCOPE_CREATE_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    await expect(page).toHaveURL(/\/admin\/access-scope\/create/)
    expect(page.url()).not.toContain('/login')
  })

  test('page content is accessible (not blank) for authenticated user', async ({ page }) => {
    await navigateTo(page)
    const main = page.locator('main, #app')
    await expect(main).toBeVisible()
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Guest (no storageState) navigates to /admin/access-scope → redirect to /login
// QA: Guest navigates to /admin/access-scope/create → redirect to /login
// QA: Guest navigates to /admin/access-scope/edit/123 → redirect to /login
