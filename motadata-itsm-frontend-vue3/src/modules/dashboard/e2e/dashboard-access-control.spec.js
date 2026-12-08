import { test, expect } from '@playwright/test'

/**
 * AUTH GUARD TESTS — Dev Owned
 *
 * Runs WITHOUT auth (guest project in playwright.config.js).
 *
 * The dashboard routes are declared `meta: { public: true }` with a custom
 * `beforeResolve` guard that redirects to `auth.login` when:
 *   !authStore.loggedIn && !routeTo.query.mid
 *
 * The guard fires asynchronously after the Vue app boots and Pinia hydrates.
 * We use `waitForURL` (up to 8s) to give the guard time to fire, then
 * assert the redirect happened.
 *
 * Known limitation: if the test environment uses server-side session cookies
 * (persistent across browser profiles), the guest context may already appear
 * authenticated to the app, and the redirect won't fire. In that case the
 * test surfaces the real product gap — the guard only works with client-side
 * auth (localStorage token), not server-side sessions.
 */
test.describe('Dashboard — Access Control (Guest)', () => {
  test.beforeEach(async ({ context }) => {
    // Clear cookies so any server-side session from a prior run doesn't leak.
    await context.clearCookies()
  })

  test('main dashboard redirects unauthenticated user to login', async ({ page }) => {
    await page.goto('/dashboard', { waitUntil: 'domcontentloaded', timeout: 30000 })
    // Give the async beforeResolve guard time to fire and redirect
    await page.waitForURL(/\/login|\/support-portal/, { timeout: 8000 }).catch(() => {})
    const url = page.url()
    expect(
      url.includes('/login') || url.includes('/support-portal'),
      `Auth guard did not redirect — dashboard is accessible without login. ` +
        `Possible causes: (1) beforeResolve fires before authStore hydrates ` +
        `(timing bug), (2) server-side session persists across browser contexts. ` +
        `Got: ${url}`
    ).toBeTruthy()
    expect(url).not.toMatch(/\/dashboard$/)
  })

  test('manage dashboard redirects unauthenticated user to login', async ({ page }) => {
    await page.goto('/dashboard/managedashboard', { waitUntil: 'domcontentloaded', timeout: 30000 })
    await page.waitForURL(/\/login|\/support-portal/, { timeout: 8000 }).catch(() => {})
    const url = page.url()
    expect(
      url.includes('/login') || url.includes('/support-portal'),
      `Auth guard did not redirect — managedashboard accessible without login. Got: ${url}`
    ).toBeTruthy()
    expect(url).not.toContain('/dashboard/managedashboard')
  })

  test('announcements redirects unauthenticated user to login', async ({ page }) => {
    await page.goto('/dashboard/announcements', { waitUntil: 'domcontentloaded', timeout: 30000 })
    await page.waitForURL(/\/login|\/support-portal/, { timeout: 8000 }).catch(() => {})
    const url = page.url()
    expect(
      url.includes('/login') || url.includes('/support-portal'),
      `Auth guard did not redirect — announcements accessible without login. Got: ${url}`
    ).toBeTruthy()
    expect(url).not.toContain('/dashboard/announcements')
  })

  test('dashboard edit route redirects unauthenticated user to login', async ({ page }) => {
    await page.goto('/dashboard/edit/1', { waitUntil: 'domcontentloaded', timeout: 30000 })
    await page.waitForURL(/\/login|\/support-portal/, { timeout: 8000 }).catch(() => {})
    const url = page.url()
    expect(
      url.includes('/login') || url.includes('/support-portal'),
      `Auth guard did not redirect — edit route accessible without login. Got: ${url}`
    ).toBeTruthy()
    expect(url).not.toContain('/dashboard/edit')
  })

  test('KPI widget viewer redirects unauthenticated user to login', async ({ page }) => {
    await page.goto('/dashboard/view/kpi/1', { waitUntil: 'domcontentloaded', timeout: 30000 })
    await page.waitForURL(/\/login|\/support-portal/, { timeout: 8000 }).catch(() => {})
    const url = page.url()
    expect(
      url.includes('/login') || url.includes('/support-portal'),
      `Auth guard did not redirect — KPI viewer accessible without login. Got: ${url}`
    ).toBeTruthy()
    expect(url).not.toContain('/dashboard/view')
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Technician with any dashboard write permission (create/update/delete) can access managedashboard
// QA: Technician without any dashboard write permission cannot reach edit/:id (redirect/403)
// QA: CXO technician sees only their allowed dashboards
// QA: ?mid= query param on main route bypasses auth guard correctly
