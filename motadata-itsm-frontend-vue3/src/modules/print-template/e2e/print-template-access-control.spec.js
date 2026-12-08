import { test, expect } from '@playwright/test'

/**
 * AUTH GUARD TESTS — Dev Owned
 *
 * Runs WITHOUT auth (guest project). Verifies the /admin route guards redirect
 * unauthenticated users away from every print-template surface.
 *
 * The redirect is performed client-side by the Vue router guard and lands AFTER
 * `domcontentloaded`, so we wait for the URL to settle on /login (or
 * /support-portal) before asserting.
 *
 * STRONG assertions: use the PATHNAME, not the full URL — the login page echoes
 * the original path back in a `?redirectFrom=` query param, so a substring check
 * on the whole URL would wrongly see the protected path there.
 */
async function assertRedirectedToAuth(page, route) {
  await page.goto(route)
  await page
    .waitForURL(/\/(login|support-portal)/, { timeout: 15000 })
    .catch(() => {})
  const pathname = new URL(page.url()).pathname
  expect(
    pathname === '/login' || pathname.includes('/support-portal'),
    `Expected redirect to /login or /support-portal, landed on "${pathname}"`,
  ).toBeTruthy()
  expect(pathname).not.toContain('/admin/print-template')
}

test.describe('Print Template — Access Control (Guest)', () => {

  test('list route redirects unauthenticated users', async ({ page }) => {
    await assertRedirectedToAuth(page, '/admin/print-template?type=request')
  })

  test('create route redirects unauthenticated users', async ({ page }) => {
    await assertRedirectedToAuth(page, '/admin/print-template/create?type=request')
  })

  test('edit route redirects unauthenticated users', async ({ page }) => {
    await assertRedirectedToAuth(page, '/admin/print-template/edit/request/1?type=request')
  })
})
