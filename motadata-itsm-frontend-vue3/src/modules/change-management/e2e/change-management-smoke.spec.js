import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, ALL_ROUTES } from './change-management.fixture'

/**
 * SMOKE TESTS — Dev Owned (change-management admin settings)
 *
 * Every sub-page loads at its URL, renders real content, throws no JS errors.
 * Plus the base redirect and per-route browser-refresh resilience.
 */
test.describe('Change Management — Smoke (Authenticated)', () => {

  test('base path redirects to the risk-type page', async ({ page }) => {
    await navigateTo(page)
    await expect(page).toHaveURL(/\/admin\/change-management\/risk-type/)
  })

  for (const route of ALL_ROUTES) {
    test(`"${route}" loads at correct URL`, async ({ page }) => {
      await navigateTo(page, route)
      await expect(page).toHaveURL(new RegExp(`/admin/change-management/${route}`))
    })

    test(`"${route}" #app renders real content`, async ({ page }) => {
      await navigateTo(page, route)
      const content = await page.locator('#app').innerHTML()
      expect(content.length).toBeGreaterThan(500)
    })

    test(`"${route}" has no JavaScript errors`, async ({ page }) => {
      await assertNoJsErrors(page, () => navigateTo(page, route))
    })
  }
})

// ─── Browser refresh — Industry-Standard SPA Resilience ───────────────────────
test.describe('Change Management — Browser refresh (Authenticated)', () => {
  for (const route of ALL_ROUTES) {
    test(`refreshing "${route}" stays on the page with content`, async ({ page }) => {
      await navigateTo(page, route)
      await page.reload({ waitUntil: 'domcontentloaded' })
      await page.waitForTimeout(2500)
      await expect(page).toHaveURL(new RegExp(`/admin/change-management/${route}`))
      const content = await page.locator('#app').innerHTML()
      expect(content.length).toBeGreaterThan(500)
    })
  }
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Settings changes persist across reloads and affect change-create dropdowns
