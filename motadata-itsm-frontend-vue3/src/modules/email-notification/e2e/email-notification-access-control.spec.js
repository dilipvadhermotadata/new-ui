import { test, expect } from '@playwright/test'
import { navigateTo, discoverNotificationRef } from './email-notification.fixture'

/**
 * ACCESS CONTROL — Dev Owned
 * Admin module — all routes require authentication. Runs in the authenticated
 * project (repo convention for admin modules): verify a logged-in user reaches
 * the route and is NOT bounced to /login.
 */
test.describe('Email Notification — Access Control (Authenticated)', () => {
  test('authenticated user can access the notification list', async ({ page }) => {
    await navigateTo(page)
    await expect(page).toHaveURL(/\/admin\/email-notification/)
    expect(page.url()).not.toContain('/login')
  })

  test('authenticated user can access a notification edit page', async ({ page }) => {
    const ref = await discoverNotificationRef(page)
    test.skip(!ref, 'No notification record discovered')
    await navigateTo(page, `${ref.moduleName}/${ref.id}`)
    await expect(page).toHaveURL(
      new RegExp(`/admin/email-notification/${ref.moduleName}/${ref.id}`)
    )
    expect(page.url()).not.toContain('/login')
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Non-admin technician cannot access /admin/email-notification routes
// QA: Role/permission matrix — who can edit vs view notifications
