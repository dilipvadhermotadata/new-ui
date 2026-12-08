import { test, expect } from '@playwright/test'

/**
 * AUTH GUARD TESTS — Dev Owned
 *
 * Runs without auth (the `guest` Playwright project). Every protected route
 * under /patch must redirect an unauthenticated user away from the route —
 * the app sends them to /login?redirectFrom=... .
 */
// Patch is a heavy module — Vite first-compile on the dev server can take 45s+.
// Bump nav timeout for all goto calls in this file accordingly.
const GOTO_OPTS = { waitUntil: 'domcontentloaded', timeout: 90000 }

test.describe('Patch — Access Control (Guest)', () => {
  test.describe.configure({ timeout: 180_000 })

  test('list route redirects unauthenticated users to login', async ({
    page,
  }) => {
    await page.goto('/patch', GOTO_OPTS)
    await page.waitForTimeout(1500)
    const url = page.url()
    const pathname = new URL(url).pathname
    expect(
      pathname.startsWith('/login') || pathname.startsWith('/support-portal'),
      `Expected pathname to start with /login, got: ${pathname} (full URL ${url})`
    ).toBeTruthy()
    expect(pathname).not.toBe('/patch')
  })

  test('create route redirects unauthenticated users to login', async ({
    page,
  }) => {
    await page.goto('/patch/create', GOTO_OPTS)
    await page.waitForTimeout(1500)
    const url = page.url()
    const pathname = new URL(url).pathname
    expect(
      pathname.startsWith('/login') || pathname.startsWith('/support-portal'),
      `Expected pathname to start with /login, got: ${pathname} (full URL ${url})`
    ).toBeTruthy()
    expect(pathname).not.toBe('/patch/create')
  })

  test('detail route redirects unauthenticated users to login', async ({
    page,
  }) => {
    await page.goto('/patch/1', GOTO_OPTS)
    await page.waitForTimeout(1500)
    const url = page.url()
    const pathname = new URL(url).pathname
    expect(
      pathname.startsWith('/login') || pathname.startsWith('/support-portal'),
      `Expected pathname to start with /login, got: ${pathname} (full URL ${url})`
    ).toBeTruthy()
    expect(pathname).not.toBe('/patch/1')
  })

  test('auto-patch-test sub-route redirects unauthenticated users', async ({
    page,
  }) => {
    await page.goto('/patch/auto-patch-test', GOTO_OPTS)
    await page.waitForTimeout(1500)
    const pathname = new URL(page.url()).pathname
    expect(
      pathname.startsWith('/login') || pathname.startsWith('/support-portal')
    ).toBeTruthy()
    expect(pathname).not.toBe('/patch/auto-patch-test')
  })

  test('automatic-patch-deployment sub-route redirects unauthenticated users', async ({
    page,
  }) => {
    await page.goto('/patch/automatic-patch-deployment', GOTO_OPTS)
    await page.waitForTimeout(1500)
    const pathname = new URL(page.url()).pathname
    expect(
      pathname.startsWith('/login') || pathname.startsWith('/support-portal')
    ).toBeTruthy()
    expect(pathname).not.toBe('/patch/automatic-patch-deployment')
  })

  test('login redirect preserves the requested route', async ({ page }) => {
    await page.goto('/patch', GOTO_OPTS)
    await page.waitForTimeout(1500)
    // STRONG: redirectFrom query param round-trips the original route so the
    // user is sent back after a successful login.
    const url = page.url()
    expect(
      url.includes('redirectFrom=%2Fpatch') || url.includes('redirectFrom=/patch'),
      `Expected redirectFrom=/patch in URL, got: ${url}`
    ).toBeTruthy()
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: After login redirect, user lands back on the requested /patch route
// QA: Technician without 'patch' allowed module sees 404
// QA: Tenant without PATCH license sees upgrade-plan page (see main.vue:45-47)
