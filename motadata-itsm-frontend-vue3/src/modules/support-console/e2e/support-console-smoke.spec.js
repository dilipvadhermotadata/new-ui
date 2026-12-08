import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors } from './support-console.fixture'

/**
 * SMOKE TESTS — Dev Owned
 * Admin module: /admin/support-console/  (single-route "Application Maintenance" console)
 *
 * Accuracy: URL assertion is STRONG (toHaveURL fails on wrong route).
 *           #app content uses a 500-char floor — catches blank/error pages.
 *           JS-error assertion fails on any uncaught exception (minus KNOWN_ERRORS).
 */
test.describe('Support Console — Smoke (Authenticated)', () => {
  test('page loads at correct URL', async ({ page }) => {
    await navigateTo(page)
    await expect(page).toHaveURL(/\/admin\/support-console\/?$/)
  })

  test('page #app renders real content', async ({ page }) => {
    await navigateTo(page)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('page renders the "Application Maintenance" header', async ({ page }) => {
    await navigateTo(page)
    // MCP-confirmed h4 heading
    await expect(page.getByRole('heading', { name: 'Application Maintenance' }).first()).toBeVisible()
  })

  test('page has no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })
})

// ─── Browser refresh — Industry Standard SPA Resilience ───────────────────────
test.describe('Support Console — Browser refresh (Authenticated)', () => {
  test('refreshing the page stays on the route with content', async ({ page }) => {
    await navigateTo(page)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/admin\/support-console\/?$/)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('refreshing keeps the "Application Maintenance" header visible', async ({ page }) => {
    await navigateTo(page)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page.getByRole('heading', { name: 'Application Maintenance' }).first()).toBeVisible()
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Each maintenance action executes and reports success/failure
// QA: License-gated tabs hide correctly on SaaS / non-default-tenant
