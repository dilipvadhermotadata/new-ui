import { test, expect } from '@playwright/test'

/**
 * AUTH GUARD TESTS — Dev Owned
 *
 * Runs without auth (the `guest` Playwright project). Every protected route
 * under /remote-deployment must redirect an unauthenticated user away from
 * the route — the app sends them to /login?redirectFrom=... .
 *
 * Routes embed a :configType path param — the canonical
 * patch_remote_deployment value is exercised; auth-guard logic is the same
 * for every configType.
 */

// Remote-deployment shares the heavy patch-side bundle — first Vite compile
// on the dev server can take 45s+. Bump nav timeout for all goto calls.
const GOTO_OPTS = { waitUntil: 'domcontentloaded', timeout: 90000 }
const CONFIG_TYPE = 'patch_remote_deployment'
const LIST_PATH = `/remote-deployment/${CONFIG_TYPE}`
const CREATE_PATH = `/remote-deployment/${CONFIG_TYPE}/create`
const DETAIL_PATH = `/remote-deployment/${CONFIG_TYPE}/1`
const EDIT_PATH = `/remote-deployment/${CONFIG_TYPE}/edit/1`

test.describe('Remote Deployment — Access Control (Guest)', () => {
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

  test('create route redirects unauthenticated users to login', async ({
    page,
  }) => {
    await page.goto(CREATE_PATH, GOTO_OPTS)
    await page.waitForTimeout(1500)
    const url = page.url()
    const pathname = new URL(url).pathname
    expect(
      pathname.startsWith('/login') || pathname.startsWith('/support-portal'),
      `Expected pathname to start with /login, got: ${pathname} (full URL ${url})`
    ).toBeTruthy()
    expect(pathname).not.toBe(CREATE_PATH)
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

  test('edit route redirects unauthenticated users to login', async ({
    page,
  }) => {
    await page.goto(EDIT_PATH, GOTO_OPTS)
    await page.waitForTimeout(1500)
    const pathname = new URL(page.url()).pathname
    expect(
      pathname.startsWith('/login') || pathname.startsWith('/support-portal')
    ).toBeTruthy()
    expect(pathname).not.toBe(EDIT_PATH)
  })

  test('login redirect preserves the requested route', async ({ page }) => {
    await page.goto(LIST_PATH, GOTO_OPTS)
    await page.waitForTimeout(1500)
    const url = page.url()
    // STRONG: redirectFrom query param round-trips the original route so the
    // user is sent back after a successful login. URL-encoded or raw form
    // both acceptable.
    const encoded = encodeURIComponent(LIST_PATH)
    expect(
      url.includes(`redirectFrom=${encoded}`) ||
        url.includes(`redirectFrom=${LIST_PATH}`),
      `Expected redirectFrom=${LIST_PATH} in URL, got: ${url}`
    ).toBeTruthy()
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: After login redirect, user lands back on the requested /remote-deployment route
// QA: Technician without remote-deployment allowed module sees 404
// QA: Tenant without PATCH license blocked from /remote-deployment/patch_remote_deployment
// QA: Tenant without PACKAGES license blocked from /remote-deployment/packages_remote_deployment
