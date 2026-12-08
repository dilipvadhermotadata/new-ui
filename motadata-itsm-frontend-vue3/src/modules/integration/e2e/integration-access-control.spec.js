import { test, expect } from '@playwright/test'

/**
 * AUTH GUARD TESTS — Dev Owned
 *
 * Runs WITHOUT auth (guest project). Verifies the integration admin route guards
 * redirect unauthenticated users away.
 *
 * STRONG: the ACTIVE pathname after redirect must be /login or /support-portal.
 *         The app preserves the original route in a `redirectFrom` query param,
 *         so we assert on URL.pathname — not a whole-URL substring — to avoid a
 *         false failure from that param.
 *
 * ⚠️ MCP-UNVALIDATED — redirect behaviour derived from the asset access-control
 *    reference; confirm against the live app once the dev server is back up.
 */
function activePath(page) {
  return new URL(page.url()).pathname
}

test.describe('Integration — Access Control (Guest)', () => {
  test('integration route redirects unauthenticated users', async ({ page }) => {
    await page.goto('/admin/integration')
    await page.waitForLoadState('domcontentloaded')
    await page.waitForTimeout(1500)
    const path = activePath(page)
    expect(path).toMatch(/^\/(login|support-portal)/)
    expect(path).not.toBe('/admin/integration')
  })

  test('admin root redirects unauthenticated users', async ({ page }) => {
    await page.goto('/admin')
    await page.waitForLoadState('domcontentloaded')
    await page.waitForTimeout(1500)
    const path = activePath(page)
    expect(path).toMatch(/^\/(login|support-portal)/)
    expect(path).not.toBe('/admin')
  })
})
