import { test, expect } from '@playwright/test'

/**
 * AUTH GUARD TESTS — Dev Owned
 *
 * Runs without auth (the `guest` Playwright project). The Setup Center is a
 * post-login onboarding page — an unauthenticated user must be redirected to
 * /login (with redirectFrom preserving the target).
 */
const GOTO_OPTS = { waitUntil: 'domcontentloaded', timeout: 90000 }
const SETUP_PATH = '/setup'

test.describe('Setup Center — Access Control (Guest)', () => {
  test.describe.configure({ timeout: 180_000 })

  test('/setup redirects unauthenticated users to login', async ({ page }) => {
    await page.goto(SETUP_PATH, GOTO_OPTS)
    await page.waitForURL(/\/login|\/support-portal/, { timeout: 15000 }).catch(() => {})
    const url = page.url()
    const pathname = new URL(url).pathname
    expect(
      pathname.startsWith('/login') || pathname.startsWith('/support-portal'),
      `Expected pathname to start with /login, got: ${pathname} (full URL ${url})`
    ).toBeTruthy()
    expect(pathname).not.toBe(SETUP_PATH)
  })

  test('/setup does not leak the Setup Center to guests', async ({ page }) => {
    await page.goto(SETUP_PATH, GOTO_OPTS)
    await page.waitForURL(/\/login|\/support-portal/, { timeout: 15000 }).catch(() => {})
    // STRONG negative: the Setup Center title must never render for an
    // unauthenticated visitor (they were redirected to /login).
    await expect(
      page.getByText('Setup Center - Configure your ServiceOps', { exact: false })
    ).toHaveCount(0)
  })

  test('login redirect preserves the requested route', async ({ page }) => {
    await page.goto(SETUP_PATH, GOTO_OPTS)
    await page.waitForURL(/redirectFrom/, { timeout: 15000 }).catch(() => {})
    const url = page.url()
    const encoded = encodeURIComponent(SETUP_PATH)
    expect(
      url.includes(`redirectFrom=${encoded}`) ||
        url.includes(`redirectFrom=${SETUP_PATH}`),
      `Expected redirectFrom=${SETUP_PATH} in URL, got: ${url}`
    ).toBeTruthy()
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: After login, redirect lands back on /setup
// QA: A user who already skipped setup is not force-redirected to /setup
