import { test, expect } from '@playwright/test'

/**
 * AUTH GUARD TESTS — Dev Owned
 *
 * Runs WITHOUT auth (guest project). Verifies route guards keep unauthenticated
 * users out of the access-scope admin routes.
 *
 * STRONG: the ACTIVE pathname after redirect must be /login or /support-portal,
 *         and must NOT be the requested admin route. The app preserves the
 *         original route in a `redirectFrom` query param, so we assert on
 *         URL.pathname — not a whole-URL substring — to avoid a false failure.
 */
function activePath(page) {
  return new URL(page.url()).pathname
}

test.describe('Custom Scope — Access Control (Guest)', () => {
  test('list route redirects unauthenticated users', async ({ page }) => {
    await page.goto('/admin/access-scope')
    await page.waitForLoadState('domcontentloaded')
    await page.waitForTimeout(1500)
    const path = activePath(page)
    expect(path).toMatch(/^\/(login|support-portal)/)
    expect(path).not.toBe('/admin/access-scope')
  })

  test('create route redirects unauthenticated users', async ({ page }) => {
    await page.goto('/admin/access-scope/create')
    await page.waitForLoadState('domcontentloaded')
    await page.waitForTimeout(1500)
    const path = activePath(page)
    expect(path).toMatch(/^\/(login|support-portal)/)
    expect(path).not.toBe('/admin/access-scope/create')
  })

  test('edit route redirects unauthenticated users', async ({ page }) => {
    await page.goto('/admin/access-scope/edit/1')
    await page.waitForLoadState('domcontentloaded')
    await page.waitForTimeout(1500)
    const path = activePath(page)
    expect(path).toMatch(/^\/(login|support-portal)/)
    expect(path).not.toBe('/admin/access-scope/edit/1')
  })
})
