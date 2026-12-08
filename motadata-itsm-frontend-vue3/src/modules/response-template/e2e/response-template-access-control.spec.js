import { test, expect } from '@playwright/test'

/**
 * RESPONSE TEMPLATE — AUTH GUARD TESTS (Dev Owned)
 * Runs WITHOUT auth (guest project). The router-level guard redirects for every
 * declared route, regardless of whether the route's component is wired — so the
 * create/edit routes are valid auth-guard targets even though their views are
 * dead code.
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

test.describe('Response Template — Access Control (Guest)', () => {

  test('list route redirects unauthenticated users', async ({ page }) => {
    await page.goto('/admin/response-template')
    await page.waitForLoadState('domcontentloaded')
    await page.waitForTimeout(1500)
    const { pathname, onAuth } = landedOnAuthPage(page.url())
    expect(onAuth, `Expected an auth page, landed on ${pathname}`).toBeTruthy()
    expect(pathname).not.toMatch(/^\/admin\/response-template/)
  })

  test('create route redirects unauthenticated users', async ({ page }) => {
    await page.goto('/admin/response-template/create')
    await page.waitForLoadState('domcontentloaded')
    await page.waitForTimeout(1500)
    const { pathname, onAuth } = landedOnAuthPage(page.url())
    expect(onAuth, `Expected an auth page, landed on ${pathname}`).toBeTruthy()
    expect(pathname).not.toMatch(/^\/admin\/response-template/)
  })

  test('edit route redirects unauthenticated users', async ({ page }) => {
    await page.goto('/admin/response-template/1')
    await page.waitForLoadState('domcontentloaded')
    await page.waitForTimeout(1500)
    const { pathname, onAuth } = landedOnAuthPage(page.url())
    expect(onAuth, `Expected an auth page, landed on ${pathname}`).toBeTruthy()
    expect(pathname).not.toMatch(/^\/admin\/response-template/)
  })
})
