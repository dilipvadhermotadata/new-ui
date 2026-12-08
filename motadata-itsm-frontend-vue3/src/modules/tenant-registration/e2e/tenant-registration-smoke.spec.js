import { test, expect } from '@playwright/test'
import {
  REGISTER_URL,
  ACTIVATE_URL,
  navigateTo,
  navigateToRegister,
  assertNoJsErrors,
} from './tenant-registration.fixture'

/**
 * SMOKE TESTS — Dev Owned (Guest / unauthenticated — these are PUBLIC routes)
 *
 * Accuracy:
 *   • URL assertion is STRONG — toHaveURL fails on wrong route.
 *   • JS error assertion fails on any uncaught exception (KNOWN_ERRORS filtered).
 *   • App content uses a 500-char minimum (not 0) — catches blank/error pages.
 *   • Public-route guard: /register must NOT redirect to /login when
 *     unauthenticated — a regression here would lock new tenants out entirely.
 *   • /activate without a token must redirect to /404 (token is mandatory).
 */
test.describe('Tenant Registration — Smoke (Guest)', () => {
  // ── /register route ─────────────────────────────────────────────────────────

  test('register page loads at /register', async ({ page }) => {
    await navigateToRegister(page)
    await expect(page).toHaveURL(/\/register$/)
  })

  test('register page #app renders real content', async ({ page }) => {
    await navigateToRegister(page)
    // 500 chars rules out blank/error pages
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('register page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateToRegister(page))
  })

  test('register page stays PUBLIC — no redirect to /login when unauthenticated', async ({
    page,
  }) => {
    await navigateToRegister(page)
    // STRONG: the public registration form must remain reachable without auth.
    const url = page.url()
    expect(url).toContain('/register')
    expect(url).not.toContain('/login')
  })

  // ── /activate route ─────────────────────────────────────────────────────────

  test('activate page without a token redirects to /404', async ({ page }) => {
    await navigateTo(page, ACTIVATE_URL)
    // The activate view router.replace()s to the 404 route when ?token is absent.
    await expect(page).toHaveURL(/\/404$/)
  })

  // ── Browser refresh — Industry Standard SPA Resilience ──────────────────────
  // Pin the public route through a hard reload. Catches store-hydration,
  // route-guard, and bundle-splitting regressions that pure navigation misses.

  test('refreshing the register page stays on /register with the form', async ({
    page,
  }) => {
    await navigateToRegister(page)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/register$/)
    // STRONG: the submit button must survive the reload — not just any content.
    await expect(page.locator('#register-btn')).toBeVisible()
  })

  test('refreshing /activate without a token still lands on /404', async ({
    page,
  }) => {
    await navigateTo(page, ACTIVATE_URL)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/404$/)
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Full registration submit with valid data → success state + activation email
// QA: Activation with a REAL valid token → set-password form renders + submit works
// QA: Tenant sub-domain provisioning completes end-to-end
