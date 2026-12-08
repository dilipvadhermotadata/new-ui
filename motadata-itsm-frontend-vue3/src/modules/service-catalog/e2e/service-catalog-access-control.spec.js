import { test, expect } from '@playwright/test'

/**
 * AUTH GUARD TESTS — Dev Owned (service-catalog)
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
  ['list', '/service-catalog'],
  ['create', '/service-catalog/create'],
  ['edit', '/service-catalog/1'],
]

test.describe('Service Catalog — Access Control (Guest)', () => {
  for (const [label, path] of guarded) {
    test(`${label} route redirects unauthenticated users`, async ({ page }) => {
      await page.goto(path)
      await page.waitForLoadState('domcontentloaded')
      await page.waitForTimeout(1500)
      const { pathname, onAuth } = landedOnAuthPage(page.url())
      expect(onAuth, `Expected an auth page, landed on ${pathname}`).toBeTruthy()
      expect(pathname).not.toMatch(/^\/service-catalog/)
    })
  }
})
