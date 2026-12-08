import { test, expect } from '@playwright/test'
import {
  ACTIVATE_URL,
  CHECKVALIDITY_API,
  INVALID_TOKEN,
  navigateTo,
} from './tenant-registration.fixture'

/**
 * ACTIVATION PAGE TESTS — Dev Owned (Guest), Negative / Resilience focused.
 *
 * The `/activate` set-password page is token-gated. A real, valid activation
 * token only exists transiently after a backend registration, so the happy
 * path (render set-password form → submit → redirect to tenant portal) is QA
 * territory. Dev pins the two resilience contracts that must never silently
 * break:
 *   1. No token  → router.replace to /404 (token is mandatory).
 *   2. Bad token → validity check fires, an Error alert renders, and the
 *      set-password form is NOT shown (no password input leaks through).
 */
test.describe('Tenant Registration — Activation Page (Guest)', () => {
  // ── No token → 404 ──────────────────────────────────────────────────────────

  test('activation without a token redirects to /404', async ({ page }) => {
    await navigateTo(page, ACTIVATE_URL)
    // STRONG: the onMounted guard router.replace()s to the 404 route.
    await expect(page).toHaveURL(/\/404$/)
  })

  // ── Invalid token → validity check + Error alert, no form ───────────────────

  test('invalid token triggers the validity-check API', async ({ page }) => {
    const responsePromise = page
      .waitForResponse(
        (resp) =>
          resp.url().includes(CHECKVALIDITY_API) &&
          resp.request().method() === 'GET',
        { timeout: 20000 }
      )
      .catch(() => null)

    await navigateTo(page, `${ACTIVATE_URL}?token=${INVALID_TOKEN}`)
    const response = await responsePromise
    // STRONG: the activation page MUST call checkvalidity with the token.
    expect(
      response,
      'Activation page did not call the checkvalidity API'
    ).not.toBeNull()
  })

  test('invalid token renders an Error alert, not the set-password form', async ({
    page,
  }) => {
    await navigateTo(page, `${ACTIVATE_URL}?token=${INVALID_TOKEN}`)
    await page.waitForTimeout(2000)

    // STRONG: MCP-captured error alert content for a non-resolvable tenant.
    const errorHeading = page.getByRole('heading', { name: 'Error' }).first()
    await expect(errorHeading).toBeVisible()
    await expect(page.locator('.ant-alert-error').first()).toContainText(
      'Tenant URL is not valid or not found.'
    )
  })

  test('invalid token does NOT expose a password input', async ({ page }) => {
    await navigateTo(page, `${ACTIVATE_URL}?token=${INVALID_TOKEN}`)
    await page.waitForTimeout(2000)
    // STRONG: the set-password form must be gated behind a valid token —
    // a regression that renders it on an invalid token is a security hole.
    const passwordInput = page.locator('input[type="password"]').first()
    await expect(passwordInput).toBeHidden()
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Valid token → set-password form renders + success notification shown
// QA: Valid token + matching passwords → POST /public/register/activate → redirect to portalUrl/login
// QA: Password < 8 chars or confirm-mismatch on activate → per-field validation
// QA: Expired / already-used token → correct user-facing message
