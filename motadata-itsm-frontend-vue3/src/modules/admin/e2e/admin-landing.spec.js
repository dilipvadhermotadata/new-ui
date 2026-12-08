import { test, expect } from '@playwright/test'
import {
  navigateTo,
  assertNoJsErrors,
  searchInput,
  moduleCards,
} from './admin.fixture'

/**
 * LANDING / CARD-HUB TESTS — Dev Owned
 *
 * The admin landing is a client-rendered card hub. Accuracy focus:
 *   - URL pinned with toHaveURL
 *   - The module-card grid actually renders (≥1 card)
 *   - The search box filters the grid live (no-match → 0 cards; clear → cards back)
 *   - Clicking a card item navigates deeper into an admin sub-route
 *
 * There is NO page-load API on this page, so there is no API-integration test —
 * cards are built from license + preference store state.
 */
test.describe('Admin — Landing Page (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('landing page lands on /admin', async ({ page }) => {
    await expect(page).toHaveURL(/\/admin\/?$/)
  })

  test('module card grid renders at least one card', async ({ page }) => {
    const cards = moduleCards(page)
    // STRONG: an authenticated admin must see ≥1 module card.
    await expect(cards.first()).toBeVisible({ timeout: 15000 })
    expect(await cards.count()).toBeGreaterThan(0)
  })

  test('search box is present and accepts input', async ({ page }) => {
    const input = searchInput(page)
    await expect(input).toBeVisible()
    await expect(input).toBeEnabled()
    await input.fill('workflow')
    await expect(input).toHaveValue('workflow')
    await input.clear()
  })

  // ── Client-side filter ────────────────────────────────────────────────────

  test('a no-match search term filters the grid down to zero cards', async ({
    page,
  }) => {
    const cards = moduleCards(page)
    await expect(cards.first()).toBeVisible({ timeout: 15000 })
    const initialCount = await cards.count()
    expect(initialCount).toBeGreaterThan(0)

    const input = searchInput(page)
    await input.fill('zzzz-no-such-admin-module-xyz')
    // STRONG: filteredModules empties → no cards render.
    await expect
      .poll(async () => await cards.count(), {
        message: 'Expected the no-match search term to clear the card grid',
        timeout: 10000,
      })
      .toBe(0)
  })

  test('clearing the search term restores the card grid', async ({ page }) => {
    const cards = moduleCards(page)
    await expect(cards.first()).toBeVisible({ timeout: 15000 })

    const input = searchInput(page)
    await input.fill('zzzz-no-such-admin-module-xyz')
    await expect.poll(async () => await cards.count(), { timeout: 10000 }).toBe(0)

    await input.clear()
    // STRONG: clearing restores the full grid.
    await expect
      .poll(async () => await cards.count(), {
        message: 'Expected clearing the search to restore the card grid',
        timeout: 10000,
      })
      .toBeGreaterThan(0)
  })

  // ── Navigation ────────────────────────────────────────────────────────────

  test('clicking a card item navigates into an admin sub-route', async ({
    page,
  }) => {
    // Card items render as FlotoLinks with class="item" (module-card.vue:20).
    const firstItem = page.locator('.single-card a.item').first()
    await expect(firstItem).toBeVisible({ timeout: 15000 })
    await firstItem.click()
    await page.waitForLoadState('domcontentloaded')
    await page.waitForTimeout(1500)
    // STRONG: must leave the bare /admin landing for a deeper route.
    await expect(page).not.toHaveURL(/\/admin\/?$/)
  })

  // ── Console hygiene ──────────────────────────────────────────────────────

  test('landing page has no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Card set exactly matches the tenant's licensed + user-allowed modules
// QA: Search highlight wraps the matched fragment in the card item label
// QA: Each card link lands on the correct module's landing route
// QA: MSP / multi-tenant / AI cards appear only under the right license flags
