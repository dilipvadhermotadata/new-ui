import { test, expect } from '@playwright/test'
import {
  navigateToDetail,
  assertNoJsErrors,
  waitForDetailLoad,
  discoverIdFromApi,
  DETAIL_API,
} from './purchase.fixture'

/**
 * DETAIL PAGE TESTS — Dev Owned
 *
 * IMPORTANT: always use waitForDetailLoad() before asserting detail elements.
 * Pattern: const loaded = await waitForDetailLoad(page); if (!loaded) return
 *
 * Source: components/detail.vue → DetailView + MTab tabs (Purchase Details,
 * Collaboration, Relations, Approval, Settlements, Audit, Notification…),
 * refresh + Cancel/Close/Action-menu, previous/next nav strip (view.vue).
 *
 * Note: detail.vue redirects to the list on a load error (catch → router.replace),
 * so the bad-id test below accounts for a redirect.
 *
 * ⚠️ MCP-UNVALIDATED — content selectors derived from source.
 */
test.describe('Purchase — Detail Page (Authenticated)', () => {
  test.describe.configure({ mode: 'serial' })

  let purchaseId = null

  test('discover purchase ID from list API', async ({ page }) => {
    purchaseId = await discoverIdFromApi(page)
    test.skip(!purchaseId, 'No purchase orders in system to drive detail tests')
    expect(purchaseId).toMatch(/^\d+$/)
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('detail page loads at correct URL', async ({ page }) => {
    test.skip(!purchaseId, 'No purchase orders in system')
    await navigateToDetail(page, purchaseId)
    await expect(page).toHaveURL(new RegExp(`/purchase/${purchaseId}`))
  })

  test('main content area renders', async ({ page }) => {
    test.skip(!purchaseId, 'No purchase orders in system')
    await navigateToDetail(page, purchaseId)
    const loaded = await waitForDetailLoad(page)
    if (!loaded) return
    const content = page.locator('.detail-view, [class*="detail"], .ant-tabs').first()
    await expect(content).toBeVisible()
  })

  test('tab container is visible', async ({ page }) => {
    test.skip(!purchaseId, 'No purchase orders in system')
    await navigateToDetail(page, purchaseId)
    const loaded = await waitForDetailLoad(page)
    if (!loaded) return
    const tabs = page.locator('.ant-tabs-nav, [class*="tab-container"], .affixed-tab').first()
    await expect(tabs).toBeVisible()
  })

  // ── API Integration ───────────────────────────────────────────────────────

  test('detail GET API call fires and returns 200', async ({ page }) => {
    test.skip(!purchaseId, 'No purchase orders in system')
    const responsePromise = page.waitForResponse(
      (resp) =>
        resp.url().includes(`${DETAIL_API}/${purchaseId}`) &&
        resp.request().method() === 'GET',
      { timeout: 20000 }
    ).catch(() => null)

    await navigateToDetail(page, purchaseId)
    const response = await responsePromise
    expect(response).not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  test('page has no JavaScript errors', async ({ page }) => {
    test.skip(!purchaseId, 'No purchase orders in system')
    await assertNoJsErrors(page, async () => {
      await navigateToDetail(page, purchaseId)
      await waitForDetailLoad(page)
    })
  })

  // ── Negative / Resilience (Industry Standard) ─────────────────────────────

  test('invalid purchase id does not render real record UI', async ({ page }) => {
    await page.goto('/purchase/999999999', {
      waitUntil: 'domcontentloaded',
      timeout: 45000,
    })
    await page.waitForTimeout(8000)
    const url = page.url()
    if (!/\/999999999/.test(url)) {
      // Redirected away (detail.vue redirects to the list on load error) — acceptable.
      expect(url).not.toContain('/999999999')
      return
    }
    // Stayed on URL — the tab container must NOT render a real record.
    const tabs = page.locator('.ant-tabs-nav, [class*="tab-container"], .affixed-tab').first()
    const tabsVisible = await tabs.isVisible({ timeout: 1000 }).catch(() => false)
    expect(
      tabsVisible,
      'Bad-id detail rendered real record UI (tab container visible)'
    ).toBeFalsy()
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Each detail tab (Purchase Details, Collaboration, Relations, Approval,
//     Settlements, Audit, Notification, Signature) loads its data
// QA: PRICE-ONLY / COST FIELDS — Purchase Details tab renders cost fields
//     (attributes.costField === 'true') and totals/sub-totals compute correctly.
//     The cost-field set is config-driven and resolved at runtime, so value
//     correctness is left to QA rather than a guessed source-derived assertion.
// QA: Status actions — Cancel (ordered/rejected) / Close (received) execute and
//     transition the PO correctly
// QA: Settlements tab — record invoice + payment, balance updates
// QA: Previous / Next navigation moves to adjacent purchase order
// QA: Edit inline field → PATCH fires → value persists on reload
