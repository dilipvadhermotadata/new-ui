import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, SETUP_URL } from './product-setup.fixture'

/**
 * LANDING PAGE TESTS — Dev Owned  (the "List" surface of this module)
 *
 * setup.vue renders three guide cards ("explorer items"): Basic, SLA, Automation.
 * There is no data table, no search API, and no create route — so the structural
 * surface here is: the three cards render, each has an enabled "Explore more"
 * button, the skip control is present, and clicking the (non-gated) Basic card
 * navigates to /setup/basic.
 *
 * Accuracy: assertions are URL-based or on stable structural selectors. We avoid
 *           toContainText on i18n-resolved labels — the dev server was down so
 *           the resolved English text could not be captured; locale resolution
 *           is QA-validated text, not a Dev structural signal.
 *
 * ⚠️ MCP-UNVALIDATED — selectors derived from setup.vue source.
 */
test.describe('Product-Setup — Landing Page (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page, SETUP_URL)
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('branding logo renders on the landing page', async ({ page }) => {
    // #header-logo is the only stable id on the page (the left-rail logo).
    const logo = page.locator('#header-logo').first()
    await expect(logo).toBeVisible()
  })

  test('all three guide cards render (basic / sla / automation)', async ({ page }) => {
    // Each guide is an .explorer-item with a distinct modifier class.
    await expect(page.locator('.explorer-item.metric').first()).toBeVisible()
    await expect(page.locator('.explorer-item.log').first()).toBeVisible()
    await expect(page.locator('.explorer-item.flow').first()).toBeVisible()
  })

  test('exactly three guide cards are present', async ({ page }) => {
    const cards = page.locator('.explorer-item')
    // STRONG: the module defines exactly three guides — Basic, SLA, Automation.
    await expect(cards).toHaveCount(3)
  })

  test('each guide card exposes an enabled "Explore more" button', async ({ page }) => {
    const cards = page.locator('.explorer-item')
    const count = await cards.count()
    expect(count).toBe(3)
    for (let i = 0; i < count; i++) {
      const btn = cards.nth(i).locator('button').first()
      await expect(btn).toBeVisible()
      await expect(btn).toBeEnabled()
    }
  })

  test('skip-initial-setup control is present', async ({ page }) => {
    // FlotoAnchorLink with aria-label = t('skip_initial_setup').
    const skip = page.getByRole('link', { name: /skip/i }).first()
    await expect(skip).toBeVisible()
  })

  // ── Navigation ─────────────────────────────────────────────────────────────

  test('Basic guide card navigates to /setup/basic', async ({ page }) => {
    // Basic is NOT license-gated (only SLA/Automation are), so its button always
    // navigates — making it the deterministic Dev navigation check.
    const basicCard = page.locator('.explorer-item.metric').first()
    await basicCard.locator('button').first().click()
    await page.waitForLoadState('domcontentloaded')
    await page.waitForTimeout(1000)
    // STRONG: route must change to the basic guide.
    await expect(page).toHaveURL(/\/setup\/basic/)
  })

  test('page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page, SETUP_URL))
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: SLA card with NO Request module in license → error toast, no navigation
// QA: Automation card with NO Request/Asset module → error toast, no navigation
// QA: Skip → router.push(dashboard); "Do not show again" → skipGuidePermanently()
// QA: Card copy/labels resolve correctly per active locale (i18n correctness)
// QA: isSetupCompleted=true hides the "Do not show this again" checkbox
