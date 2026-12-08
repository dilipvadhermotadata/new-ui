import { test, expect } from '@playwright/test'

/**
 * AUTH GUARD TESTS — Dev Owned
 *
 * Runs without auth (the `guest` Playwright project). Every protected route
 * under /admin/packages must redirect an unauthenticated user away from the
 * route — the app sends them to /login?redirectFrom=... .
 */
test.describe('Packages — Access Control (Guest)', () => {
  test('list route redirects unauthenticated users to login', async ({
    page,
  }) => {
    await page.goto('/admin/packages', { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(1500)
    const url = page.url()
    const pathname = new URL(url).pathname
    expect(
      pathname.startsWith('/login') || pathname.startsWith('/support-portal'),
      `Expected pathname to start with /login, got: ${pathname} (full URL ${url})`
    ).toBeTruthy()
    // STRONG: the live pathname is no longer the protected route — the
    // /admin/packages reference only survives in the redirectFrom query.
    expect(pathname).not.toBe('/admin/packages')
  })

  test('create route redirects unauthenticated users to login', async ({
    page,
  }) => {
    await page.goto('/admin/packages/create', { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(1500)
    const url = page.url()
    const pathname = new URL(url).pathname
    expect(
      pathname.startsWith('/login') || pathname.startsWith('/support-portal'),
      `Expected pathname to start with /login, got: ${pathname} (full URL ${url})`
    ).toBeTruthy()
    expect(pathname).not.toBe('/admin/packages/create')
  })

  test('edit/detail route redirects unauthenticated users to login', async ({
    page,
  }) => {
    await page.goto('/admin/packages/1', { waitUntil: 'domcontentloaded', timeout: 45000 })
    await page.waitForTimeout(1500)
    const url = page.url()
    const pathname = new URL(url).pathname
    expect(
      pathname.startsWith('/login') || pathname.startsWith('/support-portal'),
      `Expected pathname to start with /login, got: ${pathname} (full URL ${url})`
    ).toBeTruthy()
    expect(pathname).not.toBe('/admin/packages/1')
  })

  test('login redirect preserves the requested route', async ({ page }) => {
    await page.goto('/admin/packages', { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(1500)
    // STRONG: redirectFrom query param round-trips the original route so the
    // user is sent back after a successful login.
    const url = page.url()
    expect(
      url.includes('redirectFrom=%2Fadmin%2Fpackages') ||
        url.includes('redirectFrom=/admin/packages'),
      `Expected redirectFrom=/admin/packages in URL, got: ${url}`
    ).toBeTruthy()
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: After login redirect, user lands back on /admin/packages
// QA: Technician without 'admin.deployment' module sees 404
// QA: Tenant without DEPLOYMENT license sees upgrade-plan page
