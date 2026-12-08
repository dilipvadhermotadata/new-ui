import { test, expect } from '@playwright/test'

/**
 * AUTH GUARD TESTS — Dev Owned
 *
 * Runs WITHOUT auth (guest project). Verifies route guards redirect
 * unauthenticated users away from the IT-Infrastructure (Support Channels)
 * admin routes.
 *
 * STRONG: the ACTIVE pathname after redirect must be /login or /support-portal.
 *         The app preserves the original route in a `redirectFrom` query param
 *         (e.g. /login?redirectFrom=/admin/support-channels/...), so we assert
 *         on URL.pathname — not a substring of the whole URL — to avoid a false
 *         pass from that param.
 *
 * ⚠️ MCP-UNVALIDATED — redirect behaviour derived from existing module guards.
 */
function activePath(page) {
  return new URL(page.url()).pathname
}

test.describe('IT-Infrastructure — Access Control (Guest)', () => {

  test('ldap list route redirects unauthenticated users', async ({ page }) => {
    await page.goto('/admin/support-channels/ldap-configurations')
    await page.waitForLoadState('domcontentloaded')
    await page.waitForTimeout(1500)
    const path = activePath(page)
    expect(path).toMatch(/^\/(login|support-portal)/)
    expect(path).not.toBe('/admin/support-channels/ldap-configurations')
  })

  test('scim list route redirects unauthenticated users', async ({ page }) => {
    await page.goto('/admin/support-channels/scim-provisioning')
    await page.waitForLoadState('domcontentloaded')
    await page.waitForTimeout(1500)
    const path = activePath(page)
    expect(path).toMatch(/^\/(login|support-portal)/)
    expect(path).not.toBe('/admin/support-channels/scim-provisioning')
  })

  test('email config route redirects unauthenticated users', async ({ page }) => {
    await page.goto('/admin/support-channels/emails')
    await page.waitForLoadState('domcontentloaded')
    await page.waitForTimeout(1500)
    const path = activePath(page)
    expect(path).toMatch(/^\/(login|support-portal)/)
    expect(path).not.toBe('/admin/support-channels/emails')
  })

  test('chat-flow detail route redirects unauthenticated users', async ({ page }) => {
    await page.goto('/admin/support-channels/ai-bot/chat-flow/1')
    await page.waitForLoadState('domcontentloaded')
    await page.waitForTimeout(1500)
    const path = activePath(page)
    expect(path).toMatch(/^\/(login|support-portal)/)
    expect(path).not.toBe('/admin/support-channels/ai-bot/chat-flow/1')
  })
})
