import { test, expect } from '@playwright/test'

/**
 * USER SURVEY — AUTH GUARD TESTS (Dev Owned)
 * Runs WITHOUT auth (guest project). The router-level guard redirects every
 * declared route.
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

async function assertGuestRedirect(page, path) {
  await page.goto(path)
  await page.waitForLoadState('domcontentloaded')
  await page.waitForTimeout(1500)
  const { pathname, onAuth } = landedOnAuthPage(page.url())
  expect(onAuth, `Expected an auth page, landed on ${pathname}`).toBeTruthy()
  expect(pathname).not.toMatch(/^\/admin\/user-survey/)
}

test.describe('User Survey — Access Control (Guest)', () => {

  test('survey list route redirects unauthenticated users', async ({ page }) => {
    await assertGuestRedirect(page, '/admin/user-survey')
  })

  test('survey detail route redirects unauthenticated users', async ({ page }) => {
    await assertGuestRedirect(page, '/admin/user-survey/1')
  })

  test('schedule-survey list route redirects unauthenticated users', async ({ page }) => {
    await assertGuestRedirect(page, '/admin/user-survey/schedule-survey')
  })

  test('create-schedule-survey route redirects unauthenticated users', async ({ page }) => {
    await assertGuestRedirect(page, '/admin/user-survey/create-schedule-survey')
  })
})
