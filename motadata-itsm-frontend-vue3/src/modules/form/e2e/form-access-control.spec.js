import { test, expect } from '@playwright/test'

/**
 * AUTH GUARD TESTS — Dev Owned
 *
 * Runs without auth (the `guest` Playwright project). The form-builder route
 * under /admin/form/:moduleName is admin-gated — an unauthenticated user must
 * be redirected away to /login (with redirectFrom preserving the target).
 */
const GOTO_OPTS = { waitUntil: 'domcontentloaded', timeout: 90000 }
const BUILDER_PATH = '/admin/form/product'
const SECONDARY_BUILDER_PATH = '/admin/form/purchase'

test.describe('Form Builder — Access Control (Guest)', () => {
  test.describe.configure({ timeout: 180_000 })

  test('builder route redirects unauthenticated users to login', async ({
    page,
  }) => {
    await page.goto(BUILDER_PATH, GOTO_OPTS)
    // The remote SPA performs the auth-guard redirect after first paint — wait
    // for the URL to actually leave the protected route, not a fixed sleep.
    await page.waitForURL(/\/login|\/support-portal/, { timeout: 15000 }).catch(() => {})
    const url = page.url()
    const pathname = new URL(url).pathname
    expect(
      pathname.startsWith('/login') || pathname.startsWith('/support-portal'),
      `Expected pathname to start with /login, got: ${pathname} (full URL ${url})`
    ).toBeTruthy()
    expect(pathname).not.toBe(BUILDER_PATH)
  })

  test('secondary builder route redirects unauthenticated users', async ({
    page,
  }) => {
    await page.goto(SECONDARY_BUILDER_PATH, GOTO_OPTS)
    await page.waitForURL(/\/login|\/support-portal/, { timeout: 15000 }).catch(() => {})
    const pathname = new URL(page.url()).pathname
    expect(
      pathname.startsWith('/login') || pathname.startsWith('/support-portal')
    ).toBeTruthy()
    expect(pathname).not.toBe(SECONDARY_BUILDER_PATH)
  })

  test('builder route does not leak the palette to guests', async ({
    page,
  }) => {
    await page.goto(BUILDER_PATH, GOTO_OPTS)
    await page.waitForURL(/\/login|\/support-portal/, { timeout: 15000 }).catch(() => {})
    // STRONG negative: the "Custom Fields" palette heading must never render
    // for an unauthenticated visitor (they were redirected to /login).
    await expect(
      page.getByRole('heading', { name: 'Custom Fields', exact: true })
    ).toHaveCount(0)
  })

  test('login redirect preserves the requested route', async ({ page }) => {
    await page.goto(BUILDER_PATH, GOTO_OPTS)
    await page.waitForURL(/redirectFrom/, { timeout: 15000 }).catch(() => {})
    const url = page.url()
    // STRONG: redirectFrom round-trips the original route so the user lands
    // back after a successful login. URL-encoded or raw form both acceptable.
    const encoded = encodeURIComponent(BUILDER_PATH)
    expect(
      url.includes(`redirectFrom=${encoded}`) ||
        url.includes(`redirectFrom=${BUILDER_PATH}`),
      `Expected redirectFrom=${BUILDER_PATH} in URL, got: ${url}`
    ).toBeTruthy()
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: After login, redirect lands back on /admin/form/product
// QA: Technician without admin.<entity>.custom_field permission sees 404
// QA: Entity whose custom-field license is off is hidden from the admin nav
