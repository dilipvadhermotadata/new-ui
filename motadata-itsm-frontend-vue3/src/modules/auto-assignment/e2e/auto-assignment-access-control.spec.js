import { test, expect } from '@playwright/test'
import { AUTO_ASSIGNMENT_URL } from './auto-assignment.fixture'

/**
 * ACCESS CONTROL — Dev Owned
 * Unauthenticated access to admin routes must redirect to /login.
 * These tests run WITHOUT storageState (guest project).
 */
test.describe('Auto Assignment — Access Control (Guest)', () => {
  test('unauthenticated: /admin/auto-assignment redirects to login', async ({ page }) => {
    await page.goto(AUTO_ASSIGNMENT_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(1500)
    await expect(page).toHaveURL(/\/login/)
  })

  test('unauthenticated: no auto-assignment content is shown', async ({ page }) => {
    await page.goto(AUTO_ASSIGNMENT_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(1000)
    const heading = page.locator('h4').filter({ hasText: /Auto Assignment/i })
    await expect(heading).not.toBeVisible()
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: User without auto-assignment permission → page not accessible
// QA: Read-only user → Update button is disabled or hidden
