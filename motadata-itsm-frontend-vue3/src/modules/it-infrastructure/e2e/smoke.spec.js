import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, IT_INFRA_LDAP_URL } from './fixture'

/**
 * SMOKE TESTS — Dev Owned
 * Admin module: /admin/support-channels
 */
test.describe('IT Infrastructure — Smoke (Authenticated)', () => {
  test('page loads and redirects within support-channels', async ({ page }) => {
    await navigateTo(page)
    await expect(page).toHaveURL(/\/admin\/support-channels/)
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
    await expect(page).toHaveURL(/\/admin\/support-channels/)
  })

  test('LDAP configurations sub-page loads', async ({ page }) => {
    await page.goto(IT_INFRA_LDAP_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    await expect(page).toHaveURL(/\/admin\/support-channels\/ldap-configurations/)
  })

  test('LDAP page has no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, async () => {
      await page.goto(IT_INFRA_LDAP_URL, { waitUntil: 'domcontentloaded' })
      await page.waitForTimeout(2000)
    })
  })
})
