import { test, expect } from '@playwright/test'
import { GL_CODE_URL, COST_CENTER_URL, ADDRESS_URL } from './purchase-management.fixture.js'

test.describe('Purchase Management — Access Control (Guest)', () => {
  test('GL code page redirects unauthenticated user to login', async ({ page }) => {
    await page.goto(GL_CODE_URL)
    await page.waitForURL(/\/login/, { timeout: 10000 })
    await expect(page).toHaveURL(/\/login/)
    await expect(page.locator('h4').filter({ hasText: /gl.code/i }).first()).not.toBeVisible()
  })

  test('cost center page redirects unauthenticated user to login', async ({ page }) => {
    await page.goto(COST_CENTER_URL)
    await page.waitForURL(/\/login/, { timeout: 10000 })
    await expect(page).toHaveURL(/\/login/)
  })

  test('address page redirects unauthenticated user to login', async ({ page }) => {
    await page.goto(ADDRESS_URL)
    await page.waitForURL(/\/login/, { timeout: 10000 })
    await expect(page).toHaveURL(/\/login/)
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Technician role — verify purchase management settings are read-only
// QA: Admin role — verify full CRUD access
