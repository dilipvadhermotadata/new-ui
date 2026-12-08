import { test, expect } from '@playwright/test'

/**
 * AUTH GUARD TESTS — Dev Owned
 *
 * Runs without auth (the `guest` Playwright project). Both form-rules list
 * routes under /admin/form-rules are admin-gated — an unauthenticated user must
 * be redirected to /login (with redirectFrom preserving the target).
 */
const GOTO_OPTS = { waitUntil: 'domcontentloaded', timeout: 90000 }
const LIST_PATH = '/admin/form-rules/task'
const CUSTOM_SCRIPT_PATH = '/admin/form-rules/custom-script'

test.describe('Form Rules — Access Control (Guest)', () => {
  test.describe.configure({ timeout: 180_000 })

  test('task list route redirects unauthenticated users to login', async ({
    page,
  }) => {
    await page.goto(LIST_PATH, GOTO_OPTS)
    await page.waitForURL(/\/login|\/support-portal/, { timeout: 15000 }).catch(() => {})
    const url = page.url()
    const pathname = new URL(url).pathname
    expect(
      pathname.startsWith('/login') || pathname.startsWith('/support-portal'),
      `Expected pathname to start with /login, got: ${pathname} (full URL ${url})`
    ).toBeTruthy()
    expect(pathname).not.toBe(LIST_PATH)
  })

  test('custom-script route redirects unauthenticated users to login', async ({
    page,
  }) => {
    await page.goto(CUSTOM_SCRIPT_PATH, GOTO_OPTS)
    await page.waitForURL(/\/login|\/support-portal/, { timeout: 15000 }).catch(() => {})
    const pathname = new URL(page.url()).pathname
    expect(
      pathname.startsWith('/login') || pathname.startsWith('/support-portal')
    ).toBeTruthy()
    expect(pathname).not.toBe(CUSTOM_SCRIPT_PATH)
  })

  test('task list route does not leak the rule list to guests', async ({
    page,
  }) => {
    await page.goto(LIST_PATH, GOTO_OPTS)
    await page.waitForURL(/\/login|\/support-portal/, { timeout: 15000 }).catch(() => {})
    // STRONG negative: the "Task Form Rules" header must never render for an
    // unauthenticated visitor (they were redirected to /login).
    await expect(
      page.getByRole('heading', { name: 'Task Form Rules', exact: true })
    ).toHaveCount(0)
  })

  test('login redirect preserves the requested route', async ({ page }) => {
    await page.goto(LIST_PATH, GOTO_OPTS)
    await page.waitForURL(/redirectFrom/, { timeout: 15000 }).catch(() => {})
    const url = page.url()
    const encoded = encodeURIComponent(LIST_PATH)
    expect(
      url.includes(`redirectFrom=${encoded}`) ||
        url.includes(`redirectFrom=${LIST_PATH}`),
      `Expected redirectFrom=${LIST_PATH} in URL, got: ${url}`
    ).toBeTruthy()
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: After login, redirect lands back on /admin/form-rules/task
// QA: Technician without admin form-rules permission sees 404
// QA: Entity whose form-rules license is off is hidden from the admin nav
