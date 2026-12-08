import { test, expect } from '@playwright/test'
import { SMART_SUGGESTION_URL } from './smart-suggestion.fixture'

/**
 * ACCESS CONTROL — Dev Owned
 * Admin module — all routes require authentication.
 */
test.describe('Smart Suggestion — Access Control (Guest)', () => {
  test.use({ storageState: { cookies: [], origins: [] } })

  test('unauthenticated user is redirected from /admin/smart-suggestions', async ({ page }) => {
    await page.goto(SMART_SUGGESTION_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    await expect(page).toHaveURL(/\/login/)
  })

  test('smart-suggestion heading is not visible to unauthenticated user', async ({ page }) => {
    await page.goto(SMART_SUGGESTION_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    await expect(page.locator('h4').first()).not.toBeVisible()
  })
})


// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Non-admin technician cannot access /admin/smart-suggestions
