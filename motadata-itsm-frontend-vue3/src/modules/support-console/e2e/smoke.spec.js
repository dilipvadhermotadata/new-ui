import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors } from './fixture'

/**
 * SMOKE TESTS — Dev Owned
 * Admin module: /admin/support-console
 */
test.describe('Support Console — Smoke (Authenticated)', () => {
  test('page loads at correct URL', async ({ page }) => {
    await navigateTo(page)
    await expect(page).toHaveURL(/\/admin\/support-console\/?$/)
  })

  test('main content renders real content', async ({ page }) => {
    await navigateTo(page)
    const content = await page.locator('main, #app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('page has no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })

  test('browser refresh stays at correct URL', async ({ page }) => {
    await navigateTo(page)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    await expect(page).toHaveURL(/\/admin\/support-console/)
  })
})
