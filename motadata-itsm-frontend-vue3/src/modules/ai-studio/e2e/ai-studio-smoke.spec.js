import { test, expect } from '@playwright/test'
import {
  navigateTo,
  navigateToUrl,
  assertNoJsErrors,
  discoverIdFromApi,
  MODULE_URL,
  TEXT_INTELLIGENCE_URL,
  GOVERNANCE_URL,
} from './ai-studio.fixture'

/**
 * SMOKE TESTS — Dev Owned
 *
 * Pins every URL entry-point of the AI Studio module folder (3 route trees:
 * ai-studio, ai-text-intelligence, governance). Accuracy: URL assertion is
 * STRONG (toHaveURL fails on wrong route); #app content uses a 500-char floor
 * to rule out blank/error pages; JS-error assertion fails on any uncaught
 * exception that is not a known dev-server noise entry.
 */
test.describe('AI Studio — Smoke (Authenticated)', () => {

  // ── List route (Agents tab) ────────────────────────────────────────────────

  test('list page loads at correct URL', async ({ page }) => {
    await navigateTo(page)
    await expect(page).toHaveURL(/\/admin\/ai-studio/)
  })

  test('list page #app renders real content', async ({ page }) => {
    await navigateTo(page)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('list page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })

  // ── List route (Teams tab) ─────────────────────────────────────────────────

  test('teams tab loads at correct URL with content', async ({ page }) => {
    await navigateToUrl(page, `${MODULE_URL}?tab=teams`)
    await expect(page).toHaveURL(/\/admin\/ai-studio\?tab=teams/)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  // ── Edit Agent route ───────────────────────────────────────────────────────

  test('edit agent page loads at correct URL', async ({ page }) => {
    const id = await discoverIdFromApi(page, 'agent')
    test.skip(!id, 'No agents in system — create at least one to enable this test')
    await navigateTo(page, `edit/${id}`)
    await expect(page).toHaveURL(new RegExp(`/admin/ai-studio/edit/${id}`))
  })

  test('edit agent page has no JavaScript errors', async ({ page }) => {
    const id = await discoverIdFromApi(page, 'agent')
    test.skip(!id, 'No agents in system')
    await assertNoJsErrors(page, () => navigateTo(page, `edit/${id}`))
  })

  // ── View Agent route ───────────────────────────────────────────────────────

  test('view agent page loads at correct URL', async ({ page }) => {
    const id = await discoverIdFromApi(page, 'agent')
    test.skip(!id, 'No agents in system')
    await navigateTo(page, `view/${id}`)
    await expect(page).toHaveURL(new RegExp(`/admin/ai-studio/view/${id}`))
  })

  // ── Edit Team route ────────────────────────────────────────────────────────

  test('edit team page loads at correct URL', async ({ page }) => {
    const id = await discoverIdFromApi(page, 'team')
    test.skip(!id, 'No teams in system')
    await navigateTo(page, `edit-team/${id}`)
    await expect(page).toHaveURL(new RegExp(`/admin/ai-studio/edit-team/${id}`))
  })

  // ── AI Text Intelligence route ─────────────────────────────────────────────

  test('text intelligence page loads with content and no JS errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateToUrl(page, TEXT_INTELLIGENCE_URL))
    await expect(page).toHaveURL(/\/admin\/ai-text-intelligence/)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  // ── Governance route ───────────────────────────────────────────────────────

  test('governance page loads with content and no JS errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateToUrl(page, GOVERNANCE_URL))
    await expect(page).toHaveURL(/\/admin\/governance/)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })
})

// ─── Browser refresh — Industry Standard SPA Resilience ───────────────────────
// Hard-reload every route tree. Catches store-hydration, route-guard, and
// bundle-splitting regressions that pure navigation tests miss.
test.describe('AI Studio — Browser refresh (Authenticated)', () => {

  test('refreshing the list page stays on list with content', async ({ page }) => {
    await navigateTo(page)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/admin\/ai-studio/)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('refreshing the edit agent page stays on edit URL when a record exists', async ({ page }) => {
    const id = await discoverIdFromApi(page, 'agent')
    test.skip(!id, 'No agents in system')
    await navigateTo(page, `edit/${id}`)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(new RegExp(`/admin/ai-studio/edit/${id}`))
    await expect(page.getByRole('link', { name: 'Back' }).first()).toBeVisible()
  })

  test('refreshing the text intelligence page stays on route with content', async ({ page }) => {
    await navigateToUrl(page, TEXT_INTELLIGENCE_URL)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/admin\/ai-text-intelligence/)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('refreshing the governance page stays on route with content', async ({ page }) => {
    await navigateToUrl(page, GOVERNANCE_URL)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/admin\/governance/)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Create agent/team workflow (re-enable routes) → record appears in list
// QA: Update agent → verify changes persist on reload
// QA: Version history → restore previous version applies correctly
