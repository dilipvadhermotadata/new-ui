import { test, expect } from '@playwright/test'

/**
 * CALENDAR — AUTH GUARD TESTS (Dev Owned)
 * Runs WITHOUT auth (guest project). The module has a single top-level route.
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

test.describe('Calendar — Access Control (Guest)', () => {

  test('calendar route redirects unauthenticated users', async ({ page }) => {
    await page.goto('/calendar')
    await page.waitForLoadState('domcontentloaded')
    await page.waitForTimeout(1500)
    const { pathname, onAuth } = landedOnAuthPage(page.url())
    expect(onAuth, `Expected an auth page, landed on ${pathname}`).toBeTruthy()
    expect(pathname).not.toMatch(/^\/calendar/)
  })
})
