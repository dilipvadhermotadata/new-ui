import { test, expect } from '@playwright/test'

/**
 * AUTH GUARD TESTS — Dev Owned
 *
 * Runs without auth (the `guest` Playwright project). The custom-rules route
 * under /admin/custom-rules is admin-gated — an unauthenticated user must be
 * redirected to /login (with redirectFrom preserving the target).
 */
const GOTO_OPTS = { waitUntil: 'domcontentloaded', timeout: 90000 }
const KNOWLEDGE_PATH = '/admin/custom-rules?type=knowledge'
const PURCHASE_PATH = '/admin/custom-rules?type=purchase'

test.describe('Custom Rules — Access Control (Guest)', () => {
  test.describe.configure({ timeout: 180_000 })

  test('route redirects unauthenticated users to login', async ({ page }) => {
    await page.goto(KNOWLEDGE_PATH, GOTO_OPTS)
    await page.waitForURL(/\/login|\/support-portal/, { timeout: 15000 }).catch(() => {})
    const url = page.url()
    const pathname = new URL(url).pathname
    expect(
      pathname.startsWith('/login') || pathname.startsWith('/support-portal'),
      `Expected pathname to start with /login, got: ${pathname} (full URL ${url})`
    ).toBeTruthy()
    expect(pathname).not.toBe('/admin/custom-rules')
  })

  test('a second type also redirects unauthenticated users', async ({
    page,
  }) => {
    await page.goto(PURCHASE_PATH, GOTO_OPTS)
    await page.waitForURL(/\/login|\/support-portal/, { timeout: 15000 }).catch(() => {})
    const pathname = new URL(page.url()).pathname
    expect(
      pathname.startsWith('/login') || pathname.startsWith('/support-portal')
    ).toBeTruthy()
    expect(pathname).not.toBe('/admin/custom-rules')
  })

  test('route does not leak the rule list to guests', async ({ page }) => {
    await page.goto(KNOWLEDGE_PATH, GOTO_OPTS)
    await page.waitForURL(/\/login|\/support-portal/, { timeout: 15000 }).catch(() => {})
    // STRONG negative: the "Custom Rules" header must never render for an
    // unauthenticated visitor (they were redirected to /login).
    await expect(
      page.getByRole('heading', { name: 'Custom Rules', exact: true })
    ).toHaveCount(0)
  })

  test('login redirect preserves the requested route', async ({ page }) => {
    await page.goto(KNOWLEDGE_PATH, GOTO_OPTS)
    await page.waitForURL(/redirectFrom/, { timeout: 15000 }).catch(() => {})
    const url = page.url()
    // STRONG: redirectFrom carries the original /admin/custom-rules path.
    expect(
      url.includes('redirectFrom') && url.includes('custom-rules'),
      `Expected redirectFrom=...custom-rules in URL, got: ${url}`
    ).toBeTruthy()
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: After login, redirect lands back on /admin/custom-rules?type=knowledge
// QA: Technician without admin custom-rules permission sees 404
// QA: Entity types are filtered by the user's licensed modules
