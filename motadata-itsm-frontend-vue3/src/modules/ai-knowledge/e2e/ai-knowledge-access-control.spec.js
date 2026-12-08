import { test, expect } from '@playwright/test'

/**
 * AUTH GUARD TESTS — Dev Owned
 * Runs WITHOUT auth (guest project). Verifies the /admin route guards redirect
 * unauthenticated users away from every AI Knowledge surface.
 *
 * The redirect is performed client-side by the Vue router guard, so it lands
 * AFTER `domcontentloaded`. We wait for the URL to settle on /login (or
 * /support-portal) before asserting.
 *
 * STRONG assertions: final URL must land on /login or /support-portal and must
 * NOT remain on the protected route.
 */
async function assertRedirectedToAuth(page, protectedPath, route) {
  await page.goto(route)
  await page
    .waitForURL(/\/(login|support-portal)/, { timeout: 15000 })
    .catch(() => {})
  // Use the PATHNAME, not the full URL: the login page echoes the original path
  // back in a `?redirectFrom=` query param, so a substring check on the whole
  // URL would wrongly see the protected path there.
  const pathname = new URL(page.url()).pathname
  expect(
    pathname === '/login' || pathname.includes('/support-portal'),
    `Expected redirect to /login or /support-portal, landed on "${pathname}"`,
  ).toBeTruthy()
  expect(pathname).not.toBe(protectedPath)
}

test.describe('AI Knowledge — Access Control (Guest)', () => {

  test('folder list route redirects unauthenticated users', async ({ page }) => {
    await assertRedirectedToAuth(page, '/admin/knowledge', '/admin/knowledge')
  })

  test('folder detail route redirects unauthenticated users', async ({ page }) => {
    await assertRedirectedToAuth(page, '/admin/knowledge', '/admin/knowledge/7')
  })

  test('collection element route redirects unauthenticated users', async ({ page }) => {
    await assertRedirectedToAuth(page, '/admin/knowledge', '/admin/knowledge/7/collection/11')
  })
})
