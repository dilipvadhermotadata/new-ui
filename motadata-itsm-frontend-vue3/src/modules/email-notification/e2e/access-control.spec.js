import { test, expect } from '@playwright/test'
import { navigateTo, EMAIL_NOTIFICATION_URL } from './fixture'

/**
 * ACCESS CONTROL — Dev Owned
 * Admin module — all routes require authentication.
 */
test.describe('Email Notification — Access Control (Authenticated)', () => {
  test('authenticated user can access email-notification list', async ({ page }) => {
    await navigateTo(page)
    await expect(page).toHaveURL(/\/admin\/email-notification/)
    expect(page.url()).not.toContain('/login')
  })

  test('email-notification list does not redirect to login when authenticated', async ({ page }) => {
    await page.goto(EMAIL_NOTIFICATION_URL, { waitUntil: 'domcontentloaded' })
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
// QA: Guest (no storageState) navigates to /admin/email-notification → redirected to /login
// QA: Non-admin technician cannot access /admin/email-notification routes
