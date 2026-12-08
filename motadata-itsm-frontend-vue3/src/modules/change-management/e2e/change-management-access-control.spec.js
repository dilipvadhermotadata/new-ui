import { test, expect } from '@playwright/test'
import { BASE_URL, ROUTES } from './change-management.fixture'

/**
 * AUTH GUARD TESTS — Dev Owned (change-management admin settings)
 *
 * Guest project. Assert on PATHNAME (guard redirects to /login?redirectFrom=…).
 */
function landedOnAuthPage(rawUrl) {
  const { pathname } = new URL(rawUrl)
  return {
    pathname,
    onAuth: pathname.startsWith('/login') || pathname.includes('/support-portal'),
  }
}

const guarded = [
  ['base (redirects to risk-type)', BASE_URL],
  ['risk type', `${BASE_URL}/${ROUTES.riskType}`],
  ['change type', `${BASE_URL}/${ROUTES.changeType}`],
  ['reason type', `${BASE_URL}/${ROUTES.reasonType}`],
  ['target environment', `${BASE_URL}/${ROUTES.targetEnvironment}`],
]

test.describe('Change Management — Access Control (Guest)', () => {
  for (const [label, path] of guarded) {
    test(`${label} route redirects unauthenticated users`, async ({ page }) => {
      await page.goto(path)
      await page.waitForLoadState('domcontentloaded')
      await page.waitForTimeout(1500)
      const { pathname, onAuth } = landedOnAuthPage(page.url())
      expect(onAuth, `Expected an auth page, landed on ${pathname}`).toBeTruthy()
      expect(pathname).not.toMatch(/^\/admin\/change-management/)
    })
  }
})
