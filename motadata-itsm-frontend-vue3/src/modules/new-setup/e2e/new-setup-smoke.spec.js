import { test, expect } from '@playwright/test'
import {
  navigateToSetup,
  waitForSetupLoad,
  assertNoJsErrors,
  TITLE_TEXT,
} from './new-setup.fixture'

/**
 * SMOKE TESTS — Dev Owned
 *
 * Pins the Setup Center route:
 *   - URL is reached (toHaveURL — STRONG)
 *   - #app paints real content (≥500 chars rules out blank/error pages)
 *   - the title + at least one capability card render
 *   - no unexpected JS errors leak
 *
 * Anchors captured live: title "Setup Center - Configure your ServiceOps" and
 * the capability-card collapse headers (Request Management, Automation, …).
 */
test.describe('Setup Center — Smoke (Authenticated)', () => {
  test('setup center loads at /setup', async ({ page }) => {
    await navigateToSetup(page)
    await expect(page).toHaveURL(/\/setup\/?$/)
  })

  test('setup center #app renders real content', async ({ page }) => {
    await navigateToSetup(page)
    await waitForSetupLoad(page)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('setup center renders its title', async ({ page }) => {
    await navigateToSetup(page)
    await waitForSetupLoad(page)
    // STRONG: the live-captured title proves the Setup Center mounted.
    await expect(page.getByText(TITLE_TEXT, { exact: false }).first()).toBeVisible()
  })

  test('setup center renders capability cards', async ({ page }) => {
    await navigateToSetup(page)
    await waitForSetupLoad(page)
    // STRONG: at least one known capability card renders. "Request Management"
    // is the first card and is license-independent for this account.
    await expect(
      page.getByText('Request Management', { exact: false }).first()
    ).toBeVisible()
  })

  test('setup center has no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateToSetup(page))
  })
})

// ─── Browser refresh — SPA resilience (Industry Standard) ────────────────────
test.describe('Setup Center — Browser refresh (Authenticated)', () => {
  test('refreshing /setup stays on the route with the title', async ({
    page,
  }) => {
    await navigateToSetup(page)
    await waitForSetupLoad(page)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(3000)
    await expect(page).toHaveURL(/\/setup\/?$/)
    // STRONG: the title survives the reload — the route re-hydrates.
    await expect(page.getByText(TITLE_TEXT, { exact: false }).first()).toBeVisible()
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Mark a section complete → overall-progress percent increases + persists
// QA: Click a card "Setup" row → navigates to the correct admin route
// QA: "Skip the Initial Setup" → leaves /setup and records the preference
// QA: "Do not show this again" → setup is not shown on next login
// QA: Per-license card/row visibility (cards hidden when module unlicensed)
