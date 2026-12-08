import { test, expect } from '@playwright/test'

/**
 * STATUS — AUTH GUARD TESTS (Dev Owned)
 * Runs WITHOUT auth (guest project). The single status route is type-scoped.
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

test.describe('Status — Access Control (Guest)', () => {

  test('status route redirects unauthenticated users', async ({ page }) => {
    await page.goto('/admin/status?type=request')
    await page.waitForLoadState('domcontentloaded')
    await page.waitForTimeout(1500)
    const { pathname, onAuth } = landedOnAuthPage(page.url())
    expect(onAuth, `Expected an auth page, landed on ${pathname}`).toBeTruthy()
    expect(pathname).not.toMatch(/^\/admin\/status/)
  })
})
