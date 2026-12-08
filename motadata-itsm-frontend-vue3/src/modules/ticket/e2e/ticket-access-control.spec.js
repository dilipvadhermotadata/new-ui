import { test, expect } from '@playwright/test'

/**
 * AUTH GUARD TESTS — Dev Owned (ticket type: request)
 *
 * Runs WITHOUT auth (the `guest` project — no storageState). Verifies the route
 * guard redirects unauthenticated users away from technician ticket routes.
 *
 * Accuracy note: the guard redirects to `/login?redirectFrom=<original-path>`,
 * so the protected path survives inside the query string. We therefore assert
 * on the PATHNAME (which becomes /login or /support-portal), NOT on the whole
 * URL — checking the full URL would false-fail on the redirectFrom param.
 */
function landedOnAuthPage(rawUrl) {
  const { pathname } = new URL(rawUrl)
  return {
    pathname,
    onAuth: pathname.startsWith('/login') || pathname.includes('/support-portal'),
  }
}

test.describe('Ticket Request — Access Control (Guest)', () => {

  test('list route redirects unauthenticated users', async ({ page }) => {
    await page.goto('/t/request')
    await page.waitForLoadState('domcontentloaded')
    await page.waitForTimeout(1500)
    const { pathname, onAuth } = landedOnAuthPage(page.url())
    expect(onAuth, `Expected an auth page, landed on ${pathname}`).toBeTruthy()
    // STRONG: the technician route must NOT be the active page path.
    expect(pathname).not.toMatch(/^\/t\/request/)
  })

  test('create route redirects unauthenticated users', async ({ page }) => {
    await page.goto('/t/request/create')
    await page.waitForLoadState('domcontentloaded')
    await page.waitForTimeout(1500)
    const { pathname, onAuth } = landedOnAuthPage(page.url())
    expect(onAuth, `Expected an auth page, landed on ${pathname}`).toBeTruthy()
    expect(pathname).not.toMatch(/^\/t\/request/)
  })

  test('detail route redirects unauthenticated users', async ({ page }) => {
    await page.goto('/t/request/1')
    await page.waitForLoadState('domcontentloaded')
    await page.waitForTimeout(1500)
    const { pathname, onAuth } = landedOnAuthPage(page.url())
    expect(onAuth, `Expected an auth page, landed on ${pathname}`).toBeTruthy()
    expect(pathname).not.toMatch(/^\/t\/request/)
  })
})
