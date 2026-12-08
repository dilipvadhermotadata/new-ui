import { test, expect } from '@playwright/test'

/**
 * USERS — AUTH GUARD TESTS (Dev Owned)
 * Runs WITHOUT auth (guest project). All three routes are protected.
 *
 * ACCURACY — assert on PATHNAME, not the whole URL. The guard redirects to
 * `/login?redirectFrom=<original-path>`, so the protected route survives inside
 * the query string. Parse the pathname and assert against that instead.
 */
function landedOnAuthPage(rawUrl) {
  const { pathname } = new URL(rawUrl)
  return {
    pathname,
    onAuth: pathname.startsWith('/login') || pathname.includes('/support-portal'),
  }
}

const ROUTES = [
  { name: 'list', url: '/admin/users/technician' },
  { name: 'create', url: '/admin/users/technician/create' },
  { name: 'edit', url: '/admin/users/technician/1' },
]

test.describe('Users — Access Control (Guest)', () => {
  for (const route of ROUTES) {
    test(`${route.name} route redirects unauthenticated users`, async ({ page }) => {
      await page.goto(route.url)
      await page.waitForLoadState('domcontentloaded')
      await page.waitForTimeout(1500)
      const { pathname, onAuth } = landedOnAuthPage(page.url())
      expect(onAuth, `Expected an auth page, landed on ${pathname}`).toBeTruthy()
      expect(pathname).not.toMatch(/^\/admin\/users/)
    })
  }
})
