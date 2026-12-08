import { test, expect } from '@playwright/test'

/**
 * AUTH GUARD TESTS — Dev Owned (change-model, type: change)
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
  ['list', '/admin/change-model/change'],
  ['create', '/admin/change-model/change/create'],
  ['edit', '/admin/change-model/change/edit/2'],
]

test.describe('Change Model — Access Control (Guest)', () => {
  for (const [label, path] of guarded) {
    test(`${label} route redirects unauthenticated users`, async ({ page }) => {
      await page.goto(path)
      await page.waitForLoadState('domcontentloaded')
      await page.waitForTimeout(1500)
      const { pathname, onAuth } = landedOnAuthPage(page.url())
      expect(onAuth, `Expected an auth page, landed on ${pathname}`).toBeTruthy()
      expect(pathname).not.toMatch(/^\/admin\/change-model/)
    })
  }
})
