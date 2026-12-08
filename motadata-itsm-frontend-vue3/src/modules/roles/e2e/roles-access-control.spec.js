import { test, expect } from '@playwright/test'
import { ROLES_URL, ROLES_CREATE_URL } from './roles.fixture'

/**
 * ACCESS CONTROL — Dev Owned
 * Admin module — all routes require authentication.
 */
test.describe('Roles — Access Control (Guest)', () => {
  test.use({ storageState: { cookies: [], origins: [] } })

  test('unauthenticated user is redirected from /admin/roles', async ({ page }) => {
    await page.goto(ROLES_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    await expect(page).toHaveURL(/\/login/)
  })

  test('unauthenticated user is redirected from /admin/roles/create', async ({ page }) => {
    await page.goto(ROLES_CREATE_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    await expect(page).toHaveURL(/\/login/)
  })

  test('roles heading is not visible to unauthenticated user', async ({ page }) => {
    await page.goto(ROLES_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    await expect(page.locator('h4').first()).not.toBeVisible()
  })
})


// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Non-admin technician cannot access /admin/roles routes
