import { test, expect } from '@playwright/test'
import {
  navigateToType,
  waitForRulesLoad,
  assertNoJsErrors,
} from './custom-rules.fixture'

/**
 * SMOKE TESTS — Dev Owned
 *
 * Pins the custom-rules route across its entity types:
 *   - URL is reached (toHaveURL — STRONG)
 *   - #app paints real content (≥500 chars rules out blank/error pages)
 *   - the "Custom Rules" header + entity tabs render
 *   - no unexpected JS errors leak
 *
 * Anchors captured live: header "Custom Rules" (h4), outer tabs Knowledge /
 * Purchase. Lists are empty in this environment.
 */
test.describe('Custom Rules — Smoke (Authenticated)', () => {
  test('knowledge rules load at /admin/custom-rules?type=knowledge', async ({
    page,
  }) => {
    await navigateToType(page, 'knowledge')
    await expect(page).toHaveURL(/\/admin\/custom-rules\?type=knowledge/)
  })

  test('#app renders real content', async ({ page }) => {
    await navigateToType(page, 'knowledge')
    await waitForRulesLoad(page)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('renders the "Custom Rules" header', async ({ page }) => {
    await navigateToType(page, 'knowledge')
    await waitForRulesLoad(page)
    // STRONG: the header proves the custom-rules list mounted.
    await expect(
      page.getByRole('heading', { name: 'Custom Rules', exact: true })
    ).toBeVisible()
  })

  test('renders the entity tabs', async ({ page }) => {
    await navigateToType(page, 'knowledge')
    await waitForRulesLoad(page)
    // STRONG: the Knowledge tab is the active entity tab; Publish Rules is its
    // first inner rule-stage tab. Both prove the tabbed list rendered.
    await expect(
      page.locator('.ant-tabs-tab', { hasText: 'Knowledge' }).first()
    ).toBeVisible()
    await expect(
      page.locator('.ant-tabs-tab', { hasText: 'Publish Rules' }).first()
    ).toBeVisible()
  })

  test('has no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateToType(page, 'knowledge'))
  })

  test('purchase rules load at ?type=purchase', async ({ page }) => {
    await navigateToType(page, 'purchase')
    await expect(page).toHaveURL(/\/admin\/custom-rules\?type=purchase/)
    await waitForRulesLoad(page)
    // Same header renders for a second entity type — proves the param drives
    // the page, not a knowledge-only render.
    await expect(
      page.getByRole('heading', { name: 'Custom Rules', exact: true })
    ).toBeVisible()
  })
})

// ─── Browser refresh — SPA resilience (Industry Standard) ────────────────────
test.describe('Custom Rules — Browser refresh (Authenticated)', () => {
  test('refreshing keeps the type and the header', async ({ page }) => {
    await navigateToType(page, 'knowledge')
    await waitForRulesLoad(page)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(3000)
    await expect(page).toHaveURL(/\/admin\/custom-rules\?type=knowledge/)
    // STRONG: the header survives the reload — the param route re-hydrates.
    await expect(
      page.getByRole('heading', { name: 'Custom Rules', exact: true })
    ).toBeVisible()
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Create a custom rule under a stage tab → appears in that tab's list
// QA: Edit a rule's qualification/actions → changes persist on reload
// QA: Delete a rule → confirmation → removed from the list
// QA: Switching stage tabs (Publish/Delete/Restore) loads the correct rules
// QA: Permission matrix — technician vs admin on /admin/custom-rules
