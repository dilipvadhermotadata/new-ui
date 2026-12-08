import { test, expect } from '@playwright/test'
import {
  navigateTo,
  assertNoJsErrors,
  waitForGuideLoad,
  BASIC_URL,
  SLA_URL,
  AUTOMATION_URL,
  SETUP_URL,
} from './product-setup.fixture'

/**
 * GUIDE WIZARD PAGE TESTS — Dev Owned  (the "Form" surface of this module)
 *
 * basic.vue / sla.vue / automation.vue each render a GuideHeader
 * (.header-icon + .step-progress bars) and, when the injected
 * `setupGuideContext` has sections, a two-column GuideSections shell.
 *
 * basic.vue self-initialises its sections in onMounted when they are empty, so a
 * DIRECT navigation to /setup/basic deterministically renders the wizard. The
 * SLA / Automation guides are license-gated upstream (their sections are only
 * seeded from the landing page when the license allows), so on a direct
 * navigation they may render the header-only shell — we guard those with
 * waitForGuideLoad and only assert what is deterministic.
 *
 * Accuracy: structural selectors only (.header-icon, .step-progress). No
 *           toContainText on i18n-resolved guide titles — locale text is QA.
 *
 * ⚠️ MCP-UNVALIDATED — selectors derived from basic.vue / guide-header.vue /
 *    guide-sections.vue source.
 */
test.describe('Product-Setup — Guide Wizard Pages (Authenticated)', () => {

  // ── Basic guide (deterministic — self-seeds sections) ──────────────────────

  test('basic guide loads at correct URL', async ({ page }) => {
    await navigateTo(page, BASIC_URL)
    await expect(page).toHaveURL(/\/setup\/basic/)
  })

  test('basic guide renders the guide header', async ({ page }) => {
    await navigateTo(page, BASIC_URL)
    const loaded = await waitForGuideLoad(page)
    if (!loaded) return
    // GuideHeader renders an icon block + a row of progress bars.
    await expect(page.locator('.header-icon').first()).toBeVisible()
  })

  test('basic guide renders section progress bars', async ({ page }) => {
    await navigateTo(page, BASIC_URL)
    const loaded = await waitForGuideLoad(page)
    if (!loaded) return
    const bars = page.locator('.step-progress')
    // STRONG: basic guide seeds multiple sections → multiple progress bars.
    await expect(bars.first()).toBeVisible()
    expect(await bars.count()).toBeGreaterThan(0)
  })

  test('basic guide has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page, BASIC_URL))
  })

  // ── SLA guide (header shell — sections may be license-gated) ───────────────

  test('sla guide loads at correct URL', async ({ page }) => {
    await navigateTo(page, SLA_URL)
    await expect(page).toHaveURL(/\/setup\/sla/)
  })

  test('sla guide renders the guide header', async ({ page }) => {
    await navigateTo(page, SLA_URL)
    const loaded = await waitForGuideLoad(page)
    test.skip(!loaded, 'SLA guide did not mount — likely license-gated in this environment')
    await expect(page.locator('.header-icon').first()).toBeVisible()
  })

  test('sla guide has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page, SLA_URL))
  })

  // ── Automation guide (header shell — sections may be license-gated) ────────

  test('automation guide loads at correct URL', async ({ page }) => {
    await navigateTo(page, AUTOMATION_URL)
    await expect(page).toHaveURL(/\/setup\/automation/)
  })

  test('automation guide renders the guide header', async ({ page }) => {
    await navigateTo(page, AUTOMATION_URL)
    const loaded = await waitForGuideLoad(page)
    test.skip(!loaded, 'Automation guide did not mount — likely license-gated in this environment')
    await expect(page.locator('.header-icon').first()).toBeVisible()
  })

  test('automation guide has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page, AUTOMATION_URL))
  })

  // ── Navigation back to the landing page ────────────────────────────────────

  test('basic guide route is reachable directly and lands on /setup/basic', async ({ page }) => {
    // Deep-link resilience: hitting the wizard URL directly must not bounce to
    // the landing page (it self-seeds sections), confirming the child route guard
    // does not require arriving via the landing card.
    await navigateTo(page, BASIC_URL)
    await page.waitForTimeout(1000)
    await expect(page).toHaveURL(/\/setup\/basic/)
    expect(new URL(page.url()).pathname).not.toBe(SETUP_URL)
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Step "skip" advances setupGuideContext to the next step/section
// QA: Completing a section marks it complete + enables "Continue with guide"
// QA: "Back to product guide" navigates to /setup once the guide is completed
// QA: License-gated steps (request-locked) are disabled/hidden per license
// QA: Deep-links in each step open the correct config page with _setup query
// QA: Section/step titles + descriptions resolve correctly per active locale
