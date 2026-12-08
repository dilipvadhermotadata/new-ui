import { test, expect } from '@playwright/test'
import { SECURITY_URL, navigateToSecurity, assertNoJsErrors } from './user-sessions.fixture'

/**
 * USER SESSIONS — SMOKE TESTS (Dev Owned)
 *
 * The active-sessions UI lives on the Security host page
 * (/admin/organization/security → "User Sessions" tab). These smoke tests pin
 * the host route entry-point; the tab-specific behaviour lives in
 * user-sessions-tab.spec.js.
 *
 * Accuracy: URL assertion is STRONG; JS-error assertion fails on any uncaught
 * exception; #app content uses a 500-char minimum to catch blank/error pages.
 */
test.describe('User Sessions — Smoke: Security host (Authenticated)', () => {
  test('Security page loads at the correct URL', async ({ page }) => {
    await navigateToSecurity(page)
    await expect(page).toHaveURL(new RegExp(`${SECURITY_URL}$`))
  })

  test('Security page #app renders real content', async ({ page }) => {
    await navigateToSecurity(page)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('Security page renders the User Sessions tab', async ({ page }) => {
    await navigateToSecurity(page)
    await expect(
      page.locator('.ant-tabs-tab', { hasText: /^User Sessions$/ }).first()
    ).toBeVisible()
  })

  test('Security page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateToSecurity(page))
  })
})

// ─── Browser refresh — Industry Standard SPA Resilience ───────────────────────
test.describe('User Sessions — Browser refresh (Authenticated)', () => {
  test('refreshing keeps the Security page with content', async ({ page }) => {
    await navigateToSecurity(page)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(new RegExp(`${SECURITY_URL}$`))
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Terminate a session → row removed and the session is actually ended
// QA: Download (PDF/Excel) → file generated with the session columns
// QA: License/permission gating of the Security page tabs
