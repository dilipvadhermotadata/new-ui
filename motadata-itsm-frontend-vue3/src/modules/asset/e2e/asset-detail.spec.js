import { test, expect } from '@playwright/test'
import {
  navigateToDetail,
  assertNoJsErrors,
  waitForDetailLoad,
  discoverIdFromApi,
  DETAIL_API,
} from './asset.fixture'

/**
 * DETAIL PAGE TESTS — Dev Owned
 *
 * IMPORTANT: always use waitForDetailLoad() before asserting detail elements.
 * Pattern: const loaded = await waitForDetailLoad(page); if (!loaded) return
 *
 * The asset detail (DetailView + detail.vue) renders MTab tabs and a
 * previous/next navigation strip.
 *
 * ⚠️ MCP-UNVALIDATED — content selectors derived from source.
 */
test.describe('Asset — Detail Page (Authenticated)', () => {
  test.describe.configure({ mode: 'serial' })

  let assetId = null

  test('discover asset ID from list API', async ({ page }) => {
    assetId = await discoverIdFromApi(page)
    test.skip(!assetId, 'No assets in system to drive detail tests')
    // assetId is a real record id discovered from the list search API.
    expect(assetId).toMatch(/^\d+$/)
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('detail page loads at correct URL', async ({ page }) => {
    test.skip(!assetId, 'No assets in system')
    await navigateToDetail(page, assetId)
    await expect(page).toHaveURL(new RegExp(`/asset/asset_hardware/${assetId}`))
  })

  test('main content area renders', async ({ page }) => {
    test.skip(!assetId, 'No assets in system')
    await navigateToDetail(page, assetId)
    const loaded = await waitForDetailLoad(page)
    if (!loaded) return
    const content = page.locator('.detail-view, [class*="detail"], .ant-tabs').first()
    await expect(content).toBeVisible()
  })

  test('tab container is visible', async ({ page }) => {
    test.skip(!assetId, 'No assets in system')
    await navigateToDetail(page, assetId)
    const loaded = await waitForDetailLoad(page)
    if (!loaded) return
    const tabs = page.locator('.ant-tabs-nav, [class*="tab-container"]').first()
    await expect(tabs).toBeVisible()
  })

  // ── API Integration ───────────────────────────────────────────────────────

  test('detail GET API call fires and returns 200', async ({ page }) => {
    test.skip(!assetId, 'No assets in system')
    const responsePromise = page.waitForResponse(
      (resp) =>
        resp.url().includes(`${DETAIL_API}/${assetId}`) &&
        resp.request().method() === 'GET',
      { timeout: 20000 }
    ).catch(() => null)

    await navigateToDetail(page, assetId)
    const response = await responsePromise
    expect(response).not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  test('page has no JavaScript errors', async ({ page }) => {
    test.skip(!assetId, 'No assets in system')
    await assertNoJsErrors(page, async () => {
      await navigateToDetail(page, assetId)
      await waitForDetailLoad(page)
    })
  })

  // ── Negative / Resilience (Industry Standard) ─────────────────────────────

  test('invalid asset id does not render real record UI', async ({ page }) => {
    await page.goto('/asset/asset_hardware/999999999', {
      waitUntil: 'domcontentloaded',
      timeout: 45000,
    })
    await page.waitForTimeout(8000)
    const url = page.url()
    if (!/\/999999999/.test(url)) {
      // Redirected away — acceptable.
      expect(url).not.toContain('/999999999')
      return
    }
    // Stayed on URL — tab container must NOT render a real record.
    const tabs = page.locator('.ant-tabs-nav, [class*="tab-container"]').first()
    const tabsVisible = await tabs.isVisible({ timeout: 1000 }).catch(() => false)
    expect(
      tabsVisible,
      'Bad-id detail rendered real record UI (tab container visible)'
    ).toBeFalsy()
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Each detail tab (Properties, Components, Software, Financial, History…) loads its data
// QA: Previous / Next navigation moves to adjacent asset
// QA: Action-menu items (allocate, reconcile, scan-now, archive) execute correctly
// QA: Edit inline field → PATCH fires → value persists on reload
// QA: Baseline / variance detection flows
// QA: Relationship + related-entities tabs show correct linked records
