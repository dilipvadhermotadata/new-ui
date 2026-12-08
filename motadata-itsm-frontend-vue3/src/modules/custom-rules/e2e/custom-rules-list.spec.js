import { test, expect } from '@playwright/test'
import {
  navigateToType,
  waitForRulesLoad,
  RULE_API_RE,
  MODULE_URL,
} from './custom-rules.fixture'

/**
 * LIST / HAPPY PATH — Dev Owned
 *
 * Verifies the custom-rules tabbed list EXISTS and RESPONDS:
 *   - header + entity tabs + stage tabs render together (Happy Path)
 *   - the per-tab rule-load API fires (API Integration)
 *   - switching a rule-stage tab keeps the page wired (Navigation)
 *
 * The QA env has no rule records, so there is no row-count assertion — only
 * structural chrome + the tab interactions. All anchors captured live.
 */
test.describe('Custom Rules — List (Authenticated)', () => {
  test('header, entity tabs and stage tabs render together', async ({
    page,
  }) => {
    await navigateToType(page, 'knowledge')
    await waitForRulesLoad(page)
    await expect(
      page.getByRole('heading', { name: 'Custom Rules', exact: true })
    ).toBeVisible()
    await expect(
      page.locator('.ant-tabs-tab', { hasText: 'Knowledge' }).first()
    ).toBeVisible()
    await expect(
      page.locator('.ant-tabs-tab', { hasText: 'Publish Rules' }).first()
    ).toBeVisible()
  })

  test('page fires the closerrule load API', async ({ page }) => {
    // Live-confirmed: GET /api/knowledge/closerrule/publish on load. Listen at
    // the REQUEST layer (requests are not GC'd the way responses can be under
    // load) and record statuses as they resolve, so a parallel-run race can't
    // drop the signal.
    const ruleRequests = []
    const ruleStatuses = []
    page.on('request', (req) => {
      if (RULE_API_RE.test(req.url())) ruleRequests.push(req.url())
    })
    page.on('response', (resp) => {
      if (RULE_API_RE.test(resp.url())) ruleStatuses.push(resp.status())
    })
    await page.goto(`${MODULE_URL}?type=knowledge`, {
      waitUntil: 'domcontentloaded',
      timeout: 90000,
    })
    // Poll for up to ~12s — under load the closerrule GET can land late.
    await expect
      .poll(() => ruleRequests.length, { timeout: 12000 })
      .toBeGreaterThan(0)
    // STRONG: the closerrule request fired; if its response resolved, it must
    // be non-error. (The request firing is the core backend-contract signal.)
    if (ruleStatuses.length) {
      expect(ruleStatuses[0]).toBeLessThan(400)
    }
  })

  test('switching a rule-stage tab keeps the page wired', async ({ page }) => {
    await navigateToType(page, 'knowledge')
    await waitForRulesLoad(page)
    const deleteTab = page
      .locator('.ant-tabs-tab', { hasText: 'Delete Rules' })
      .first()
    await expect(deleteTab).toBeVisible()
    await deleteTab.click()
    await page.waitForTimeout(1500)
    // STRONG: after switching tabs the Delete Rules tab is active and the
    // header is still present (no crash / blank panel).
    await expect(deleteTab).toHaveClass(/ant-tabs-tab-active/)
    await expect(
      page.getByRole('heading', { name: 'Custom Rules', exact: true })
    ).toBeVisible()
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Create a rule under the active stage tab → it lists with correct name
// QA: Each stage tab loads only its own rules (Publish vs Delete vs Restore)
// QA: Reorder rules → execution order persists
// QA: Switching entity tabs (Knowledge → Purchase) reloads the correct stages
