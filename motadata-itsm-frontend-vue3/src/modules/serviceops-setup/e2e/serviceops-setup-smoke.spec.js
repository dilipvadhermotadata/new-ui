import { test, expect } from '@playwright/test'
import {
  MODULE_URL,
  navigateTo,
  openWizard,
  waitForWizard,
  assertNoJsErrors,
} from './serviceops-setup.fixture'

/**
 * SMOKE TESTS — Dev Owned
 *
 * serviceops-setup is a gated one-time wizard. Smoke covers three things:
 *   1. With the gate OPEN (org stub), the wizard route renders real content.
 *   2. With the gate CLOSED (live backend, productSetupDone=true), the route
 *      redirects to /dashboard — the genuine default behavior (no stub).
 *   3. SPA resilience — a hard reload on the open wizard stays on the route.
 *
 * Accuracy: URL assertions are STRONG (toHaveURL). #app content uses a 500-char
 * floor to rule out blank/error pages. JS-error test fails on any unexpected
 * uncaught exception.
 */
test.describe('ServiceOps Setup — Smoke (Authenticated)', () => {
  test('wizard route renders the wizard when setup is incomplete', async ({ page }) => {
    await openWizard(page)
    await expect(page).toHaveURL(/\/serviceops-setup/)
    // STRONG: real wizard chrome, not a blank shell.
    await expect(page.getByRole('heading', { level: 2, name: 'ServiceOps Setup' })).toBeVisible()
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('wizard route has no JavaScript errors when rendered', async ({ page }) => {
    await assertNoJsErrors(page, async () => {
      await openWizard(page)
    })
  })

  test('route redirects to dashboard when setup is already complete', async ({ page }) => {
    // NO stub — exercises the real gate against the live backend, where the
    // seeded tenant has productSetupDone=true.
    await navigateTo(page, MODULE_URL)
    await page.waitForTimeout(2000)
    // STRONG: must leave the wizard route. Real behavior redirects to /dashboard.
    await expect(page).not.toHaveURL(/\/serviceops-setup/)
    expect(page.url()).toContain('/dashboard')
  })
})

// ─── Browser refresh — Industry Standard SPA Resilience ───────────────────────
// A hard reload on the open wizard must keep the user on the wizard with content.
// Catches store-hydration and route-guard regressions navigation tests miss.
test.describe('ServiceOps Setup — Browser refresh (Authenticated)', () => {
  test('refreshing the open wizard stays on the route with content', async ({ page }) => {
    await openWizard(page)
    // page.route stubs survive reload on the same page — gate stays open.
    await page.reload({ waitUntil: 'domcontentloaded' })
    await waitForWizard(page)
    await expect(page).toHaveURL(/\/serviceops-setup/)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Complete every step with valid data → "Launch ServiceOps" → lands on product-setup/dashboard
// QA: Re-entering the wizard after completion is blocked (productSetupDone persists)
// QA: Progress saved mid-wizard is restored on re-entry (resume on correct step)
