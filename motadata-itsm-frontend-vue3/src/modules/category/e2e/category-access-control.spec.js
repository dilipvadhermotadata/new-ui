import { test, expect } from '@playwright/test'

/**
 * CATEGORY — AUTH GUARD TESTS (Dev Owned)
 * Runs WITHOUT auth (guest project). The single tree route is type-scoped.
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

test.describe('Category — Access Control (Guest)', () => {

  test('tree route redirects unauthenticated users', async ({ page }) => {
    await page.goto('/admin/category?type=request')
    await page.waitForLoadState('domcontentloaded')
    await page.waitForTimeout(1500)
    const { pathname, onAuth } = landedOnAuthPage(page.url())
    expect(onAuth, `Expected an auth page, landed on ${pathname}`).toBeTruthy()
    expect(pathname).not.toMatch(/^\/admin\/category/)
  })
})
