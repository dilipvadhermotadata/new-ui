import { test, expect } from '@playwright/test'
import { navigateTo, TEMPLATE_URL, TEMPLATE_CREATE_URL } from './fixture'

/**
 * ACCESS CONTROL — Dev Owned
 * Admin module — all routes require authentication.
 */
test.describe('Template — Access Control (Authenticated)', () => {
  test('authenticated user can access template list', async ({ page }) => {
    await navigateTo(page)
    await expect(page).toHaveURL(/\/admin\/templates/)
    expect(page.url()).not.toContain('/login')
  })

  test('authenticated user can access template create', async ({ page }) => {
    await page.goto(TEMPLATE_CREATE_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    await expect(page).toHaveURL(/\/admin\/templates\/create/)
    expect(page.url()).not.toContain('/login')
  })

  test('page content is accessible (not blank) for authenticated user', async ({ page }) => {
    await navigateTo(page)
    const main = page.locator('main, #app')
    await expect(main).toBeVisible()
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Guest (no storageState) navigates to /admin/templates → redirect to /login
// QA: Guest navigates to /admin/templates/create → redirect to /login
// QA: Guest navigates to /admin/templates/request/123 → redirect to /login
