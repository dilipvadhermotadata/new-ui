import { test, expect } from '@playwright/test'

/**
 * AUTH GUARD TESTS — Dev Owned
 *
 * Runs WITHOUT auth (guest project). Verifies route guards redirect
 * unauthenticated users away from purchase routes.
 *
 * STRONG: the ACTIVE pathname after redirect must be /login or /support-portal.
 *         The app preserves the original route in a `redirectFrom` query param
 *         (e.g. /login?redirectFrom=/purchase), so we assert on URL.pathname —
 *         not a substring of the whole URL — to avoid a false failure from it.
 */
function activePath(page) {
  return new URL(page.url()).pathname
}

test.describe('Purchase — Access Control (Guest)', () => {

  test('list route redirects unauthenticated users', async ({ page }) => {
    await page.goto('/purchase')
    await page.waitForLoadState('domcontentloaded')
    await page.waitForTimeout(1500)
    const path = activePath(page)
    expect(path).toMatch(/^\/(login|support-portal)/)
    expect(path).not.toBe('/purchase')
  })

  test('create route redirects unauthenticated users', async ({ page }) => {
    await page.goto('/purchase/create')
    await page.waitForLoadState('domcontentloaded')
    await page.waitForTimeout(1500)
    const path = activePath(page)
    expect(path).toMatch(/^\/(login|support-portal)/)
    expect(path).not.toBe('/purchase/create')
  })

  test('detail route redirects unauthenticated users', async ({ page }) => {
    await page.goto('/purchase/1')
    await page.waitForLoadState('domcontentloaded')
    await page.waitForTimeout(1500)
    const path = activePath(page)
    expect(path).toMatch(/^\/(login|support-portal)/)
    expect(path).not.toBe('/purchase/1')
  })

  test('edit route redirects unauthenticated users', async ({ page }) => {
    await page.goto('/purchase/edit/1')
    await page.waitForLoadState('domcontentloaded')
    await page.waitForTimeout(1500)
    const path = activePath(page)
    expect(path).toMatch(/^\/(login|support-portal)/)
    expect(path).not.toBe('/purchase/edit/1')
  })
})
