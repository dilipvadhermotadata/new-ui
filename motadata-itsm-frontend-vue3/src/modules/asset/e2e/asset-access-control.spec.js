import { test, expect } from '@playwright/test'

/**
 * AUTH GUARD TESTS — Dev Owned
 *
 * Runs WITHOUT auth (guest project). Verifies route guards redirect
 * unauthenticated users away from asset routes.
 *
 * STRONG: the ACTIVE pathname after redirect must be /login or /support-portal.
 *         Note the app preserves the original route in a `redirectFrom` query
 *         param (e.g. /login?redirectFrom=/asset/asset_hardware), so we assert
 *         on URL.pathname — not a substring of the whole URL — to avoid a false
 *         failure from that param.
 */
function activePath(page) {
  return new URL(page.url()).pathname
}

test.describe('Asset — Access Control (Guest)', () => {

  test('list route redirects unauthenticated users', async ({ page }) => {
    await page.goto('/asset/asset_hardware')
    await page.waitForLoadState('domcontentloaded')
    await page.waitForTimeout(1500)
    const path = activePath(page)
    expect(path).toMatch(/^\/(login|support-portal)/)
    expect(path).not.toBe('/asset/asset_hardware')
  })

  test('create route redirects unauthenticated users', async ({ page }) => {
    await page.goto('/asset/create')
    await page.waitForLoadState('domcontentloaded')
    await page.waitForTimeout(1500)
    const path = activePath(page)
    expect(path).toMatch(/^\/(login|support-portal)/)
    expect(path).not.toBe('/asset/create')
  })

  test('detail route redirects unauthenticated users', async ({ page }) => {
    await page.goto('/asset/asset_hardware/1')
    await page.waitForLoadState('domcontentloaded')
    await page.waitForTimeout(1500)
    const path = activePath(page)
    expect(path).toMatch(/^\/(login|support-portal)/)
    expect(path).not.toBe('/asset/asset_hardware/1')
  })

  test('software-meter route redirects unauthenticated users', async ({ page }) => {
    await page.goto('/asset/asset_software/software-meter')
    await page.waitForLoadState('domcontentloaded')
    await page.waitForTimeout(1500)
    const path = activePath(page)
    expect(path).toMatch(/^\/(login|support-portal)/)
  })
})
