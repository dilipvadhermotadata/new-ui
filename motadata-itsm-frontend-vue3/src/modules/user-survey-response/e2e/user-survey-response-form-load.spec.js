import { test, expect } from '@playwright/test'
import {
  navigateTo,
  FORM_API,
  INVALID_TOKEN,
  errorHeading,
  MODULE_CONTAINER,
} from './user-survey-response.fixture'

/**
 * FORM LOAD — API Integration + Negative / Resilience — Dev Owned
 *
 * The survey form only materialises with a valid backend `uarToken`, which is
 * QA territory. What Dev CAN pin without a real token:
 *   • An invalid token is rejected by the backend (form API fires, returns 4xx).
 *   • An invalid token surfaces the error card and does NOT leak the form.
 *   • With NO token the form API is never called and the page does not crash.
 *
 * STRONG patterns: response status assertions, error-state visibility, and a
 * negative check that the submit control is absent on the rejected page.
 */
test.describe('User Survey Response — Form Load (API + Negative)', () => {

  test('invalid token: form API fires and is rejected (4xx)', async ({ page }) => {
    const responsePromise = page
      .waitForResponse(
        (resp) => resp.url().includes(FORM_API) && resp.request().method() === 'GET',
        { timeout: 20000 }
      )
      .catch(() => null)

    await navigateTo(page, INVALID_TOKEN)
    const response = await responsePromise
    // STRONG: the API must fire AND the backend must reject the bad token.
    expect(response, 'Form-load API never fired for the token').not.toBeNull()
    expect(
      response.status(),
      `Invalid token should be rejected, got ${response.status()}`,
    ).toBeGreaterThanOrEqual(400)
  })

  test('invalid token: error card shows and the form is NOT rendered', async ({ page }) => {
    await navigateTo(page, INVALID_TOKEN)
    // STRONG: the link-expired / not-authenticated error heading is visible.
    await expect(errorHeading(page)).toBeVisible()
    // STRONG negative: a rejected token must never leak the survey submit form.
    await expect(page.getByRole('button', { name: /^Submit$/i })).toHaveCount(0)
    await expect(page.locator('form')).toHaveCount(0)
  })

  test('no token: form API is not called and the page does not crash', async ({ page }) => {
    // A response that never arrives resolves to null after the timeout.
    const responsePromise = page
      .waitForResponse(
        (resp) => resp.url().includes(FORM_API) && resp.request().method() === 'GET',
        { timeout: 5000 }
      )
      .catch(() => null)

    await navigateTo(page)
    const response = await responsePromise
    // STRONG: onMounted guards on uarToken — with none, the form API must not fire.
    expect(response, 'Form API fired even though no token was supplied').toBeNull()
    // The page must still render its container (no token ≠ crash / error card).
    await expect(page.locator(MODULE_CONTAINER)).toBeVisible()
    await expect(errorHeading(page)).toHaveCount(0)
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Valid uarToken → GET form returns 200 → custom fields render per config
// QA: Fill required answers + submit → confirm modal → POST saveresponse 200
// QA: "Additional comments" honours max:255 validation
// QA: Expired (not just invalid) token → expiry-specific message
// QA: Re-submitting an already-answered survey is blocked
