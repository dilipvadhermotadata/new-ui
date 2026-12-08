import { test, expect } from '@playwright/test'
import { navigateTo, RESPONSE_TEMPLATE_URL, RESPONSE_TEMPLATE_CREATE_URL } from './fixture'

/**
 * ACCESS CONTROL — Dev Owned
 * Admin module — all routes require authentication.
 */
test.describe('Response Template — Access Control (Authenticated)', () => {
  test('authenticated user can access response template list', async ({ page }) => {
    await navigateTo(page)
    await expect(page).toHaveURL(/\/admin\/response-template/)
    expect(page.url()).not.toContain('/login')
  })

  test('authenticated user can access response template create', async ({ page }) => {
    await page.goto(RESPONSE_TEMPLATE_CREATE_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    await expect(page).toHaveURL(/\/admin\/response-template\/create/)
    expect(page.url()).not.toContain('/login')
  })

  test('page content is accessible (not blank) for authenticated user', async ({ page }) => {
    await navigateTo(page)
    const main = page.locator('main, #app')
    await expect(main).toBeVisible()
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Guest (no storageState) navigates to /admin/response-template → redirect to /login
// QA: Guest navigates to /admin/response-template/create → redirect to /login
// QA: Guest navigates to /admin/response-template/123 → redirect to /login
