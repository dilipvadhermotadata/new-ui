import { test, expect } from '@playwright/test'

/**
 * AUTH GUARD TESTS — Dev Owned
 *
 * Runs without auth (the `guest` Playwright project). Every protected route
 * under /computer must redirect an unauthenticated user away from the route —
 * the app sends them to /login?redirectFrom=... .
 *
 * Routes embed a :configType path param — the canonical patch_computers value
 * is exercised; auth-guard logic is the same for every configType.
 */
const GOTO_OPTS = { waitUntil: 'domcontentloaded', timeout: 90000 }
const CONFIG_TYPE = 'patch_computers'
const LIST_PATH = `/computer/${CONFIG_TYPE}`
const DETAIL_PATH = `/computer/${CONFIG_TYPE}/1`

test.describe('Computer — Access Control (Guest)', () => {
  test.describe.configure({ timeout: 180_000 })

  test('list route redirects unauthenticated users to login', async ({
    page,
  }) => {
    await page.goto(LIST_PATH, GOTO_OPTS)
    await page.waitForTimeout(1500)
    const url = page.url()
    const pathname = new URL(url).pathname
    expect(
      pathname.startsWith('/login') || pathname.startsWith('/support-portal'),
      `Expected pathname to start with /login, got: ${pathname} (full URL ${url})`
    ).toBeTruthy()
    expect(pathname).not.toBe(LIST_PATH)
  })

  test('detail route redirects unauthenticated users to login', async ({
    page,
  }) => {
    await page.goto(DETAIL_PATH, GOTO_OPTS)
    await page.waitForTimeout(1500)
    const pathname = new URL(page.url()).pathname
    expect(
      pathname.startsWith('/login') || pathname.startsWith('/support-portal')
    ).toBeTruthy()
    expect(pathname).not.toBe(DETAIL_PATH)
  })

  test('login redirect preserves the requested route', async ({ page }) => {
    await page.goto(LIST_PATH, GOTO_OPTS)
    await page.waitForTimeout(1500)
    const url = page.url()
    // STRONG: redirectFrom round-trips the original route so the user is sent
    // back after a successful login. URL-encoded or raw form both acceptable.
    const encoded = encodeURIComponent(LIST_PATH)
    expect(
      url.includes(`redirectFrom=${encoded}`) ||
        url.includes(`redirectFrom=${LIST_PATH}`),
      `Expected redirectFrom=${LIST_PATH} in URL, got: ${url}`
    ).toBeTruthy()
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: After login, redirect lands back on /computer/patch_computers
// QA: Technician without PATCH/DEPLOYMENT allowed module sees 404 (main.vue:36-41)
// QA: Tenant without PATCH and DEPLOYMENT license sees upgrade-plan (main.vue:32-35)
