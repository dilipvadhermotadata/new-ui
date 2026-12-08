import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors } from './auto-assignment.fixture'

/**
 * SMOKE — Dev Owned
 * URL: /admin/auto-assignment
 */
test.describe('Auto Assignment — Smoke (Authenticated)', () => {
  test('page loads at correct URL', async ({ page }) => {
    await navigateTo(page)
    await expect(page).toHaveURL(/\/admin\/auto-assignment/)
  })

  test('page renders real content (not blank)', async ({ page }) => {
    await navigateTo(page)
    const heading = page.locator('h4').filter({ hasText: /Auto Assignment/i }).first()
    await expect(heading).toBeVisible()
  })

  test('page has no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })

  // ── Browser Refresh / SPA Resilience ──────────────────────────────────────

  test('refreshing page stays on route with content', async ({ page }) => {
    await navigateTo(page)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    await expect(page).toHaveURL(/\/admin\/auto-assignment/)
    const heading = page.locator('h4').filter({ hasText: /Auto Assignment/i }).first()
    await expect(heading).toBeVisible()
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Switch module tab → settings load for that module
// QA: Change strategy → save → reload → persisted correctly
// QA: Round Robin settings visible when round robin selected
// QA: Smart Balance settings visible when smart balance selected
