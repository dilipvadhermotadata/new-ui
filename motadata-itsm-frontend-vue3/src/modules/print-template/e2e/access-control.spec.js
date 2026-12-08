import { test, expect } from '@playwright/test'
import { navigateTo, PRINT_TEMPLATE_URL, PRINT_TEMPLATE_CREATE_URL } from './fixture'

/**
 * ACCESS CONTROL — Dev Owned
 * Admin module — all routes require authentication.
 */
test.describe('Print Template — Access Control (Authenticated)', () => {
  test('authenticated user can access print template list', async ({ page }) => {
    await navigateTo(page)
    await expect(page).toHaveURL(/\/admin\/print-template/)
    expect(page.url()).not.toContain('/login')
  })

  test('authenticated user can access print template create', async ({ page }) => {
    await page.goto(PRINT_TEMPLATE_CREATE_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    await expect(page).toHaveURL(/\/admin\/print-template\/create/)
    expect(page.url()).not.toContain('/login')
  })

  test('page content is accessible (not blank) for authenticated user', async ({ page }) => {
    await navigateTo(page)
    const main = page.locator('main, #app')
    await expect(main).toBeVisible()
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Guest (no storageState) navigates to /admin/print-template → redirect to /login
// QA: Guest navigates to /admin/print-template/create → redirect to /login
// QA: Guest navigates to /admin/print-template/edit/request/123 → redirect to /login
