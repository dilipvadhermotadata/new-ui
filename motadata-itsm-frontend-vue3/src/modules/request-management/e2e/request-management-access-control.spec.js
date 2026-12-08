import { test, expect } from '@playwright/test'
import { BASE_URL, ROUTES } from './request-management.fixture'

/**
 * AUTH GUARD TESTS — Dev Owned (request-management admin settings)
 *
 * Runs WITHOUT auth (the `guest` project). Admin routes must redirect an
 * unauthenticated user to the login / support portal.
 *
 * Accuracy: assert on PATHNAME, not the whole URL — the guard redirects to
 * `/login?redirectFrom=<original-path>`, so the route survives in the query
 * string and a whole-URL check would false-fail.
 */
function landedOnAuthPage(rawUrl) {
  const { pathname } = new URL(rawUrl)
  return {
    pathname,
    onAuth: pathname.startsWith('/login') || pathname.includes('/support-portal'),
  }
}

const guarded = [
  ['base (redirects to matrix)', BASE_URL],
  ['priority matrix', `${BASE_URL}/${ROUTES.matrix}`],
  ['feedback setting', `${BASE_URL}/${ROUTES.feedback}`],
  ['email command settings', `${BASE_URL}/${ROUTES.emailCommand}`],
  ['source', `${BASE_URL}/${ROUTES.source}`],
]

test.describe('Request Management — Access Control (Guest)', () => {
  for (const [label, path] of guarded) {
    test(`${label} route redirects unauthenticated users`, async ({ page }) => {
      await page.goto(path)
      await page.waitForLoadState('domcontentloaded')
      await page.waitForTimeout(1500)
      const { pathname, onAuth } = landedOnAuthPage(page.url())
      expect(onAuth, `Expected an auth page, landed on ${pathname}`).toBeTruthy()
      expect(pathname).not.toMatch(/^\/admin\/request-management/)
    })
  }
})
