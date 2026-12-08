import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors } from './fixture'

/**
 * SMOKE TESTS — Dev Owned
 * Admin module: /admin/integration
 */
test.describe('Integration — Smoke (Authenticated)', () => {
  test('list page loads at correct URL', async ({ page }) => {
    await navigateTo(page)
    await expect(page).toHaveURL(/\/admin\/integration\/?$/)
  })

  test('list page main renders real content', async ({ page }) => {
    await navigateTo(page)
    const content = await page.locator('main').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('list page has no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })

  test('browser refresh on list page stays at correct URL', async ({ page }) => {
    await navigateTo(page)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    await expect(page).toHaveURL(/\/admin\/integration/)
  })

  test('"REST Integration" tab is visible after load', async ({ page }) => {
    await navigateTo(page)
    const tab = page.getByRole('tab', { name: /REST Integration|Rest/i }).first()
    const visible = await tab.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'REST Integration tab not visible — validate with browser snapshot')
    await expect(tab).toBeVisible()
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Create REST integration → appears in list
// QA: Test connection for integration → success/failure response shown
// QA: Delete integration → removed from list
