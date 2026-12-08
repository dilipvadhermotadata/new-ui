import { test, expect } from '@playwright/test'
import { navigateTo } from './support-console.fixture'

/**
 * ACCESS CONTROL — Dev Owned
 * Admin module — the route requires authentication AND the admin.organization
 * permission (main.vue replaces to 404 otherwise). Runs in the authenticated
 * project (repo convention): verify an admin user reaches the route and is NOT
 * bounced to /login or /404.
 */
test.describe('Support Console — Access Control (Authenticated)', () => {
  test('authenticated admin can access the support console', async ({ page }) => {
    await navigateTo(page)
    await expect(page).toHaveURL(/\/admin\/support-console/)
    expect(page.url()).not.toContain('/login')
  })

  test('permission gate did not bounce the admin to 404', async ({ page }) => {
    await navigateTo(page)
    // The console header only renders when hasPermission is true (admin.organization)
    await expect(page.getByRole('heading', { name: 'Application Maintenance' }).first()).toBeVisible()
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: User without admin.organization permission is redirected to 404
// QA: Role matrix — who can run reindex / DB backup / log download
