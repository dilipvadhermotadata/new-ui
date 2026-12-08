import { test, expect } from '@playwright/test'

/**
 * AUTH GUARD TESTS — Dev Owned
 *
 * Runs WITHOUT auth (guest project). Verifies route guards redirect
 * unauthenticated users away from CMDB routes.
 *
 * STRONG: the ACTIVE pathname after redirect must be /login or /support-portal.
 *         The app preserves the original route in a `redirectFrom` query param
 *         (e.g. /login?redirectFrom=/cmdb/cmdb), so we assert on URL.pathname —
 *         not a substring of the whole URL — to avoid a false pass from that param.
 */
function activePath(page) {
  return new URL(page.url()).pathname
}

test.describe('CMDB — Access Control (Guest)', () => {

  test('list route redirects unauthenticated users', async ({ page }) => {
    await page.goto('/cmdb/cmdb')
    await page.waitForLoadState('domcontentloaded')
    await page.waitForTimeout(1500)
    const path = activePath(page)
    expect(path).toMatch(/^\/(login|support-portal)/)
    expect(path).not.toBe('/cmdb/cmdb')
  })

  test('create route redirects unauthenticated users', async ({ page }) => {
    await page.goto('/cmdb/cmdb/create')
    await page.waitForLoadState('domcontentloaded')
    await page.waitForTimeout(1500)
    const path = activePath(page)
    expect(path).toMatch(/^\/(login|support-portal)/)
    expect(path).not.toBe('/cmdb/cmdb/create')
  })

  test('detail route redirects unauthenticated users', async ({ page }) => {
    await page.goto('/cmdb/cmdb/1')
    await page.waitForLoadState('domcontentloaded')
    await page.waitForTimeout(1500)
    const path = activePath(page)
    expect(path).toMatch(/^\/(login|support-portal)/)
    expect(path).not.toBe('/cmdb/cmdb/1')
  })
})
