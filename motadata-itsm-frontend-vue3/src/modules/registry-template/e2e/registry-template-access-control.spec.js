import { test, expect } from '@playwright/test'

/**
 * AUTH GUARD TESTS — Dev Owned
 *
 * Runs without auth (the `guest` Playwright project). Every protected route
 * under /admin/registry-template must redirect an unauthenticated user away
 * from the route — the app sends them to /login?redirectFrom=... .
 */
const GOTO_OPTS = { waitUntil: 'domcontentloaded', timeout: 90000 }
const LIST_PATH = '/admin/registry-template'
const CREATE_PATH = '/admin/registry-template/create'
const EDIT_PATH = '/admin/registry-template/edit/1'

test.describe('Registry Template — Access Control (Guest)', () => {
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
    const pathname = new URL(page.url()).pathname
    expect(
      pathname.startsWith('/login') || pathname.startsWith('/support-portal')
    ).toBeTruthy()
    expect(pathname).not.toBe(CREATE_PATH)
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
// QA: After login, redirect lands back on /admin/registry-template
// QA: Technician without admin access to this module sees 404 / hidden nav
