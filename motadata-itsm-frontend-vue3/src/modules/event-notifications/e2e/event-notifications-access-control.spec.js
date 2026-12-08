import { test, expect } from '@playwright/test'
import { navigateTo, discoverNotificationRef } from './event-notifications.fixture'

/**
 * ACCESS CONTROL — Dev Owned
 * Admin module — routes require authentication AND the admin.automation
 * permission (main.vue replaces to 404 otherwise). Runs in the authenticated
 * project (repo convention): verify an admin user reaches the routes and is
 * NOT bounced to /login or /404.
 */
test.describe('Event Notifications — Access Control (Authenticated)', () => {
  test('authenticated admin can access the event-notifications list', async ({ page }) => {
    await navigateTo(page)
    await expect(page).toHaveURL(/\/admin\/event-notifications/)
    expect(page.url()).not.toContain('/login')
    // permission gate must not have bounced us to 404
    await expect(page.getByRole('heading', { name: 'Event Notifications' }).first()).toBeVisible()
  })

  test('authenticated admin can access an app-notification edit page', async ({ page }) => {
    const ref = await discoverNotificationRef(page)
    test.skip(!ref, 'No notification record discovered')
    await navigateTo(page, `${ref.moduleName}/${ref.id}`)
    await expect(page).toHaveURL(
      new RegExp(`/admin/event-notifications/${ref.moduleName}/${ref.id}`)
    )
    expect(page.url()).not.toContain('/login')
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: User without admin.automation permission is redirected to 404
// QA: Service-catalog scoped notifications enforce admin.service_catalog permission
