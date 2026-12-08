import { test, expect } from '@playwright/test'
import {
  navigateTo,
  installApiMocks,
  assertNoJsErrors,
  switchToTab,
} from './integration.fixture'

/**
 * SMOKE TESTS — Dev Owned
 *
 * Accuracy: URL assertion is STRONG — toHaveURL fails on wrong route.
 *           JS error assertion fails on any uncaught exception.
 *           #app content uses a 500-char minimum (not 0) — catches blank pages.
 *
 * All outbound integration backend calls are MOCKED via installApiMocks so the
 * smoke run never reaches a real external/third-party endpoint.
 *
 * ⚠️ MCP-UNVALIDATED — selectors/labels derived from source; dev server was down.
 */
test.describe('Integration — Smoke (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await installApiMocks(page)
  })

  test('list page loads at /admin/integration', async ({ page }) => {
    await navigateTo(page)
    await expect(page).toHaveURL(/\/admin\/integration/)
  })

  test('list page #app renders real content', async ({ page }) => {
    await navigateTo(page)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('list page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })

  test('tab strip renders with multiple tabs', async ({ page }) => {
    await navigateTo(page)
    const tabCount = await page.getByRole('tab').count()
    // The module always renders at least the core tabs (rest, app, plugin,
    // report, api credential, api integration, connector, webhook).
    expect(tabCount).toBeGreaterThan(1)
  })

  test('switching to API Integration tab keeps the page on the route', async ({ page }) => {
    await navigateTo(page)
    await switchToTab(page, /API Integration/i)
    // STRONG: tab switch must not navigate away from the integration route.
    await expect(page).toHaveURL(/\/admin\/integration/)
  })
})
