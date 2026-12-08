import { test, expect } from '@playwright/test'
import { ORGANIZATION_URL, ORGANIZATION_DEPARTMENT_URL } from './organization.fixture'

/**
 * ACCESS CONTROL — Dev Owned
 * Admin module — all routes require authentication.
 */
test.describe('Organization — Access Control (Guest)', () => {
  test.use({ storageState: { cookies: [], origins: [] } })

  test('unauthenticated user is redirected from /admin/organization', async ({ page }) => {
    await page.goto(ORGANIZATION_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    await expect(page).toHaveURL(/\/login/)
  })

  test('unauthenticated user is redirected from /admin/organization/department', async ({ page }) => {
    await page.goto(ORGANIZATION_DEPARTMENT_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    await expect(page).toHaveURL(/\/login/)
  })

  test('organization heading is not visible to unauthenticated user', async ({ page }) => {
    await page.goto(ORGANIZATION_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    await expect(page.locator('h4').first()).not.toBeVisible()
  })
})


// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Non-admin technician cannot access /admin/organization routes
