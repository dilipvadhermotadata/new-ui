import { test, expect } from '@playwright/test'
import {
  navigateTo,
  assertNoJsErrors,
  SETUP_URL,
  BASIC_URL,
  SLA_URL,
  AUTOMATION_URL,
} from './product-setup.fixture'

/**
 * SMOKE TESTS — Dev Owned
 *
 * One question per test: does this route EXIST and RESPOND?
 * Accuracy: toHaveURL fails on a wrong route; the JS-error assertion fails on any
 *           uncaught exception; #app content uses a 500-char floor to rule out
 *           blank / error pages.
 *
 * This module has no API of its own, so there is no page-load API assertion here.
 *
 * ⚠️ MCP-UNVALIDATED — routes/selectors derived from source, not a live snapshot.
 */
test.describe('Product-Setup — Smoke (Authenticated)', () => {

  // ── Landing page (setup.vue) ───────────────────────────────────────────────

  test('landing page loads at correct URL', async ({ page }) => {
    await navigateTo(page, SETUP_URL)
    await expect(page).toHaveURL(/\/setup\/?$/)
  })

  test('landing page #app renders real content', async ({ page }) => {
    await navigateTo(page, SETUP_URL)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('landing page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page, SETUP_URL))
  })

  // ── Basic guide page (basic.vue) ───────────────────────────────────────────

  test('basic guide loads at correct URL', async ({ page }) => {
    await navigateTo(page, BASIC_URL)
    await expect(page).toHaveURL(/\/setup\/basic/)
  })

  test('basic guide has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page, BASIC_URL))
  })

  // ── SLA guide page (sla.vue) ───────────────────────────────────────────────

  test('sla guide loads at correct URL', async ({ page }) => {
    await navigateTo(page, SLA_URL)
    await expect(page).toHaveURL(/\/setup\/sla/)
  })

  test('sla guide has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page, SLA_URL))
  })

  // ── Automation guide page (automation.vue) ─────────────────────────────────

  test('automation guide loads at correct URL', async ({ page }) => {
    await navigateTo(page, AUTOMATION_URL)
    await expect(page).toHaveURL(/\/setup\/automation/)
  })

  test('automation guide has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page, AUTOMATION_URL))
  })
})

// ─── Browser refresh — Industry Standard SPA Resilience ───────────────────────
// Hard-reload each route. Catches store-hydration, route-guard, and
// bundle-splitting regressions that pure navigation tests miss. Especially
// relevant here because guide pages depend on the injected `setupGuideContext`
// provider re-initialising from their own onMounted when sections are empty.
test.describe('Product-Setup — Browser refresh (Authenticated)', () => {

  test('refreshing the landing page stays on /setup with content', async ({ page }) => {
    await navigateTo(page, SETUP_URL)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/setup\/?$/)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('refreshing the basic guide stays on /setup/basic with content', async ({ page }) => {
    await navigateTo(page, BASIC_URL)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/setup\/basic/)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Admin-role gate — non-admin user lands on 404 (original main.vue logic)
// QA: SLA / Automation cards license-gated — no Request/Asset module → error toast
// QA: "Do not show this again" persists skip flag across sessions
// QA: Completing all steps in a guide marks the guide complete in guidedTourStore
