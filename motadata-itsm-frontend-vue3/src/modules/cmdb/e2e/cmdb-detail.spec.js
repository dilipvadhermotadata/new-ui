import { test, expect } from '@playwright/test'
import {
  navigateToDetail,
  assertNoJsErrors,
  waitForDetailLoad,
  discoverIdFromApi,
  DETAIL_API,
} from './cmdb.fixture'

/**
 * DETAIL PAGE TESTS — Dev Owned
 *
 * IMPORTANT: always use waitForDetailLoad() before asserting detail elements.
 * Pattern: const loaded = await waitForDetailLoad(page); if (!loaded) return
 *
 * The CI detail reuses the Asset DetailView (components/detail.vue) and renders
 * MTab tabs plus a previous/next navigation strip. The relationship GRAPH is
 * covered separately in cmdb-map.spec.js.
 *
 * ⚠️ MCP-UNVALIDATED — content selectors derived from source.
 */
test.describe('CMDB — Detail Page (Authenticated)', () => {
  test.describe.configure({ mode: 'serial' })

  let ciId = null

  test('discover CI ID from list API', async ({ page }) => {
    ciId = await discoverIdFromApi(page)
    test.skip(!ciId, 'No CIs in system to drive detail tests')
    expect(ciId).toMatch(/^\d+$/)
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('detail page loads at correct URL', async ({ page }) => {
    test.skip(!ciId, 'No CIs in system')
    await navigateToDetail(page, ciId)
    await expect(page).toHaveURL(new RegExp(`/cmdb/cmdb/${ciId}`))
  })

  test('main content area renders', async ({ page }) => {
    test.skip(!ciId, 'No CIs in system')
    await navigateToDetail(page, ciId)
    const loaded = await waitForDetailLoad(page)
    if (!loaded) return
    const content = page.locator('.detail-view, [class*="detail"], .ant-tabs').first()
    await expect(content).toBeVisible()
  })

  test('tab container is visible', async ({ page }) => {
    test.skip(!ciId, 'No CIs in system')
    await navigateToDetail(page, ciId)
    const loaded = await waitForDetailLoad(page)
    if (!loaded) return
    const tabs = page.locator('.ant-tabs-nav, [class*="tab-container"]').first()
    await expect(tabs).toBeVisible()
  })

  test('relationship tab is present in the tab strip', async ({ page }) => {
    test.skip(!ciId, 'No CIs in system')
    await navigateToDetail(page, ciId)
    const loaded = await waitForDetailLoad(page)
    if (!loaded) return
    const relationshipTab = page
      .locator('.ant-tabs-tab', { hasText: /Relationship/i })
      .first()
    await expect(relationshipTab).toBeVisible()
  })

  // ── API Integration ───────────────────────────────────────────────────────

  test('detail GET API call fires and returns 200', async ({ page }) => {
    test.skip(!ciId, 'No CIs in system')
    const responsePromise = page.waitForResponse(
      (resp) =>
        resp.url().includes(`${DETAIL_API}/${ciId}`) &&
        resp.request().method() === 'GET',
      { timeout: 20000 }
    ).catch(() => null)

    await navigateToDetail(page, ciId)
    const response = await responsePromise
    expect(response).not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  test('page has no JavaScript errors', async ({ page }) => {
    test.skip(!ciId, 'No CIs in system')
    await assertNoJsErrors(page, async () => {
      await navigateToDetail(page, ciId)
      await waitForDetailLoad(page)
    })
  })

  // ── Negative / Resilience (Industry Standard) ─────────────────────────────

  test('invalid CI id does not render real record UI', async ({ page }) => {
    await page.goto('/cmdb/cmdb/999999999', {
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
// QA: Each detail tab (Properties, Components, Financial, History…) loads its data
// QA: Previous / Next navigation moves to adjacent CI
// QA: Edit inline field → PATCH fires → value persists on reload
// QA: Action-menu items (archive, relate, baseline) execute correctly
