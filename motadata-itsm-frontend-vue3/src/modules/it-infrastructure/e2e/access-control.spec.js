import { test, expect } from '@playwright/test'
import { navigateTo, IT_INFRA_URL, IT_INFRA_LDAP_URL } from './fixture'

/**
 * ACCESS CONTROL — Dev Owned
 * Admin module — all routes require authentication.
 */
test.describe('IT Infrastructure — Access Control (Authenticated)', () => {
  test('authenticated user can access support-channels', async ({ page }) => {
    await navigateTo(page)
    await expect(page).toHaveURL(/\/admin\/support-channels/)
    expect(page.url()).not.toContain('/login')
  })

  test('authenticated user can access ldap-configurations sub-page', async ({ page }) => {
    await page.goto(IT_INFRA_LDAP_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    await expect(page).toHaveURL(/\/admin\/support-channels\/ldap-configurations/)
    expect(page.url()).not.toContain('/login')
  })

  test('page content is accessible (not blank) for authenticated user', async ({ page }) => {
    await navigateTo(page)
    const main = page.locator('main, #app')
    await expect(main).toBeVisible()
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Guest (no storageState) navigates to /admin/support-channels → should redirect to /login
// QA: Guest navigates to /admin/support-channels/ldap-configurations → should redirect to /login
// QA: Authenticated non-admin user navigates → permission denied or redirect
