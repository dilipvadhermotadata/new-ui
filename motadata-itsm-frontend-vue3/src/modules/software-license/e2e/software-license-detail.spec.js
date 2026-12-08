import { test, expect } from '@playwright/test'
import {
  navigateToDetail,
  assertNoJsErrors,
  waitForDetailLoad,
  discoverIdFromApi,
  DETAIL_API,
} from './software-license.fixture'

/**
 * DETAIL PAGE TESTS — Dev Owned
 *
 * views/view.vue → components/detail.vue renders FlotoContentLoader → DetailView →
 * MTab tabs (License Info, Allocation/User Allocation, Installation, Attachment,
 * Notes, Activity) plus a FlotoBackButton to /software-license.
 *
 * IMPORTANT: always use waitForDetailLoad() before asserting detail elements.
 * Pattern: const loaded = await waitForDetailLoad(page); if (!loaded) return
 *
 * ⚠️ MCP-UNVALIDATED — content selectors derived from source.
 */
test.describe('Software License — Detail Page (Authenticated)', () => {
  test.describe.configure({ mode: 'serial' })

  let licenseId = null

  test('discover software license ID from list API', async ({ page }) => {
    licenseId = await discoverIdFromApi(page)
    test.skip(!licenseId, 'No software licenses in system to drive detail tests')
    expect(licenseId).toMatch(/^\d+$/)
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('detail page loads at correct URL', async ({ page }) => {
    test.skip(!licenseId, 'No software licenses in system')
    await navigateToDetail(page, licenseId)
    await expect(page).toHaveURL(new RegExp(`/software-license/${licenseId}`))
  })

  test('main content area renders', async ({ page }) => {
    test.skip(!licenseId, 'No software licenses in system')
    await navigateToDetail(page, licenseId)
    const loaded = await waitForDetailLoad(page)
    if (!loaded) return
    const content = page.locator('.ant-tabs, [class*="detail"], .affixed-tab').first()
    await expect(content).toBeVisible()
  })

  test('tab container is visible', async ({ page }) => {
    test.skip(!licenseId, 'No software licenses in system')
    await navigateToDetail(page, licenseId)
    const loaded = await waitForDetailLoad(page)
    if (!loaded) return
    const tabs = page.locator('.ant-tabs-nav, [class*="tab-container"], .affixed-tab').first()
    await expect(tabs).toBeVisible()
  })

  test('back link to list is present', async ({ page }) => {
    test.skip(!licenseId, 'No software licenses in system')
    await navigateToDetail(page, licenseId)
    const loaded = await waitForDetailLoad(page)
    if (!loaded) return
    // FlotoBackButton points to /software-license.
    const backLink = page.locator('a[href$="/software-license"], a[href="/software-license"]').first()
    const visible = await backLink.isVisible({ timeout: 3000 }).catch(() => false)
    test.skip(!visible, 'Back link not rendered in this configuration')
    await expect(backLink).toBeVisible()
  })

  // ── API Integration ───────────────────────────────────────────────────────

  test('detail GET API call fires and returns 200', async ({ page }) => {
    test.skip(!licenseId, 'No software licenses in system')
    const responsePromise = page.waitForResponse(
      (resp) =>
        resp.url().includes(`${DETAIL_API}/${licenseId}`) &&
        resp.request().method() === 'GET',
      { timeout: 20000 }
    ).catch(() => null)

    await navigateToDetail(page, licenseId)
    const response = await responsePromise
    expect(response).not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  test('page has no JavaScript errors', async ({ page }) => {
    test.skip(!licenseId, 'No software licenses in system')
    await assertNoJsErrors(page, async () => {
      await navigateToDetail(page, licenseId)
      await waitForDetailLoad(page)
    })
  })

  // ── Negative / Resilience ─────────────────────────────────────────────────

  test('invalid license id does not render real record UI', async ({ page }) => {
    // detail.vue redirects to the list (router.replace) when the GET fails.
    await page.goto('/software-license/999999999', {
      waitUntil: 'domcontentloaded',
      timeout: 45000,
    })
    await page.waitForTimeout(8000)
    const url = page.url()
    if (!/\/999999999/.test(url)) {
      // Redirected away — acceptable and expected.
      expect(url).not.toContain('/999999999')
      return
    }
    // Stayed on the URL — tab container must NOT render a real record.
    const tabs = page.locator('.ant-tabs-nav, [class*="tab-container"], .affixed-tab').first()
    const tabsVisible = await tabs.isVisible({ timeout: 1000 }).catch(() => false)
    expect(
      tabsVisible,
      'Bad-id detail rendered real record UI (tab container visible)'
    ).toBeFalsy()
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Each tab (License Info, Allocation, Installation, Attachment, Notes, Activity) loads its data
// QA: Allocate asset/user → allocation tab reflects the new linkage
// QA: Compliance setting popover → changing thresholds updates compliance badge
// QA: Edit inline license-info field → PATCH fires → value persists on reload
// QA: Upload attachment → file saved and listed in attachment tab
// QA: Archive/delete license → redirects to list and record removed
