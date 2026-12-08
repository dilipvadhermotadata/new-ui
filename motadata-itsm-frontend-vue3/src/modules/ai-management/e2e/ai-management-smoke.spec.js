import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors } from './ai-management.fixture'

/**
 * SMOKE TESTS — Dev Owned
 * Admin module: /admin/ai
 */
test.describe('AI Management — Smoke (Authenticated)', () => {
  test('page loads at correct URL', async ({ page }) => {
    await navigateTo(page)
    await expect(page).toHaveURL(/\/admin\/ai/)
  })

  test('page main renders real content', async ({ page }) => {
    await navigateTo(page)
    const content = await page.locator('main').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('page has no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })

  test('browser refresh stays at correct URL with content', async ({ page }) => {
    await navigateTo(page)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    await expect(page).toHaveURL(/\/admin\/ai/)
    const main = page.locator('main')
    await expect(main).toBeVisible()
  })

  test('#app has content after navigation', async ({ page }) => {
    await navigateTo(page)
    const app = page.locator('#app')
    await expect(app).not.toBeEmpty()
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: AI Management page shows correct sub-module cards/tabs based on license
// QA: AI feature toggle enables/disables sub-modules
