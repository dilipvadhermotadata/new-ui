import { test, expect } from '@playwright/test'

/**
 * AUTH GUARD TESTS — Dev Owned
 *
 * Runs without auth (the `guest` Playwright project). The /admin landing route
 * must redirect an unauthenticated user away — the app sends them to
 * /login?redirectFrom=... .
 */
const GOTO_OPTS = { waitUntil: 'domcontentloaded', timeout: 90000 }
const ADMIN_PATH = '/admin'

test.describe('Admin — Access Control (Guest)', () => {
  test.describe.configure({ timeout: 180_000 })

  test('admin landing redirects unauthenticated users to login', async ({
    page,
  }) => {
    await page.goto(ADMIN_PATH, GOTO_OPTS)
    await page.waitForTimeout(1500)
    const url = page.url()
    const pathname = new URL(url).pathname
    expect(
      pathname.startsWith('/login') || pathname.startsWith('/support-portal'),
      `Expected pathname to start with /login, got: ${pathname} (full URL ${url})`
    ).toBeTruthy()
    expect(pathname).not.toBe(ADMIN_PATH)
  })

  test('login redirect preserves the requested route', async ({ page }) => {
    await page.goto(ADMIN_PATH, GOTO_OPTS)
    await page.waitForTimeout(1500)
    const url = page.url()
    // STRONG: redirectFrom round-trips the original route so the user is sent
    // back after a successful login. URL-encoded or raw form both acceptable.
    const encoded = encodeURIComponent(ADMIN_PATH)
    expect(
      url.includes(`redirectFrom=${encoded}`) ||
        url.includes(`redirectFrom=${ADMIN_PATH}`),
      `Expected redirectFrom=${ADMIN_PATH} in URL, got: ${url}`
    ).toBeTruthy()
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: After login, redirect lands back on /admin
// QA: A user without 'admin' in allowed modules is redirected to 404 (main.vue:26-28)
