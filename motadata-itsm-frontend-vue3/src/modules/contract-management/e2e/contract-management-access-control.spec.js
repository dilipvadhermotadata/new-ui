import { test, expect } from '@playwright/test'
import { CONTRACT_TYPES_URL, MODULE_URL } from './contract-management.fixture.js'

test.describe('Contract Management — Access Control (Guest)', () => {
  test('contract types page redirects unauthenticated user to login', async ({ page }) => {
    await page.goto(CONTRACT_TYPES_URL)
    await page.waitForURL(/\/login/, { timeout: 10000 })
    await expect(page).toHaveURL(/\/login/)
    await expect(page.locator('h4').filter({ hasText: /contract/i }).first()).not.toBeVisible()
  })

  test('module root redirects unauthenticated user to login', async ({ page }) => {
    await page.goto(MODULE_URL)
    await page.waitForURL(/\/login/, { timeout: 10000 })
    await expect(page).toHaveURL(/\/login/)
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Technician role — verify read-only access on contract management settings
// QA: Admin role — verify full CRUD access
