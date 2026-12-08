import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, SCENARIO_CREATE_URL } from './scenario.fixture'

/**
 * SMOKE — Dev Owned
 * URLs:
 *   /admin/scenario          → list page
 *   /admin/scenario/create   → create form
 */
test.describe('Scenario — Smoke (Authenticated)', () => {
  test('list page loads at correct URL', async ({ page }) => {
    await navigateTo(page)
    await expect(page).toHaveURL(/\/admin\/scenario/)
  })

  test('list page renders real content (not blank)', async ({ page }) => {
    await navigateTo(page)
    const heading = page.locator('h4').filter({ hasText: /Scenario/i }).first()
    await expect(heading).toBeVisible()
  })

  test('list page has no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })

  test('create page loads without error', async ({ page }) => {
    await page.goto(SCENARIO_CREATE_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    const url = page.url()
    expect(url).not.toContain('/500')
    expect(url).not.toContain('/error')
  })

  // ── Browser Refresh / SPA Resilience ──────────────────────────────────────

  test('refreshing list page stays on route with content', async ({ page }) => {
    await navigateTo(page)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    await expect(page).toHaveURL(/\/admin\/scenario/)
    const heading = page.locator('h4').filter({ hasText: /Scenario/i }).first()
    await expect(heading).toBeVisible()
  })

  test('refreshing create page stays on route', async ({ page }) => {
    await page.goto(SCENARIO_CREATE_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(1500)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    const url = page.url()
    expect(url).toMatch(/scenario/)
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Create scenario → fill all fields → Save → appears in list
// QA: Edit scenario → update → verify updated in list
// QA: Delete scenario → confirm → removed from list
// QA: Enable/disable toggle → state persists on reload
