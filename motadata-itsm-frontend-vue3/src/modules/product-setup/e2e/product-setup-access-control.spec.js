import { test, expect } from '@playwright/test'

/**
 * AUTH GUARD TESTS — Dev Owned
 *
 * Runs WITHOUT auth (guest project). Verifies route guards redirect
 * unauthenticated users away from the Product-Setup ("Getting Started") routes.
 *
 * STRONG: the ACTIVE pathname after redirect must be /login or /support-portal.
 *         The app preserves the original route in a `redirectFrom` query param
 *         (e.g. /login?redirectFrom=/setup/basic), so we assert on URL.pathname —
 *         not a substring of the whole URL — to avoid a false pass from that
 *         param.
 *
 * ⚠️ MCP-UNVALIDATED — redirect behaviour derived from existing module guards.
 */
function activePath(page) {
  return new URL(page.url()).pathname
}

test.describe('Product-Setup — Access Control (Guest)', () => {

  test('landing route redirects unauthenticated users', async ({ page }) => {
    await page.goto('/setup')
    await page.waitForLoadState('domcontentloaded')
    await page.waitForTimeout(1500)
    const path = activePath(page)
    expect(path).toMatch(/^\/(login|support-portal)/)
    expect(path).not.toBe('/setup')
  })

  test('basic guide route redirects unauthenticated users', async ({ page }) => {
    await page.goto('/setup/basic')
    await page.waitForLoadState('domcontentloaded')
    await page.waitForTimeout(1500)
    const path = activePath(page)
    expect(path).toMatch(/^\/(login|support-portal)/)
    expect(path).not.toBe('/setup/basic')
  })

  test('sla guide route redirects unauthenticated users', async ({ page }) => {
    await page.goto('/setup/sla')
    await page.waitForLoadState('domcontentloaded')
    await page.waitForTimeout(1500)
    const path = activePath(page)
    expect(path).toMatch(/^\/(login|support-portal)/)
    expect(path).not.toBe('/setup/sla')
  })

  test('automation guide route redirects unauthenticated users', async ({ page }) => {
    await page.goto('/setup/automation')
    await page.waitForLoadState('domcontentloaded')
    await page.waitForTimeout(1500)
    const path = activePath(page)
    expect(path).toMatch(/^\/(login|support-portal)/)
    expect(path).not.toBe('/setup/automation')
  })
})
