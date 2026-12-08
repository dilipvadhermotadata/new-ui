import { test, expect } from '@playwright/test'
import {
  navigateTo,
  assertNoJsErrors,
  discoverRemoteDeploymentId,
  DETAIL_API_RE,
  CONFIG_TYPE,
} from './remote-deployment.fixture'

/**
 * DETAIL PAGE TESTS — Dev Owned
 *
 * Pins the Remote Deployment detail surface (canonical configType):
 *   - URL is reached
 *   - GET /remotedeployment/:id fires and returns 200
 *   - Back button is rendered
 *   - Tab strip is rendered (analytics, endpoint, patches/packages, …)
 *   - Negative: navigating to an invalid id replaces to the list (the SPA
 *     calls router.replace in detail.vue when the API fails — so the URL
 *     must NOT remain on /remote-deployment/<configType>/<bad-id>)
 *
 * Source: src/modules/remote-deployment/views/view.vue +
 *         src/modules/remote-deployment/components/detail.vue
 */
test.describe('Remote Deployment — Detail Page (Authenticated)', () => {
  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('detail page lands on the correct URL when a record exists', async ({
    page,
  }) => {
    const id = await discoverRemoteDeploymentId(page)
    test.skip(
      !id,
      'No remote-deployment records in this environment — create one to enable this test'
    )
    await navigateTo(page, id)
    await expect(page).toHaveURL(
      new RegExp(`/remote-deployment/${CONFIG_TYPE}/${id}$`)
    )
  })

  test('back button is visible on the detail page', async ({ page }) => {
    const id = await discoverRemoteDeploymentId(page)
    test.skip(!id, 'No remote-deployment records in this environment')
    await navigateTo(page, id)
    // detail.vue:21 — FlotoBackButton with id="back-btn".
    await expect(page.locator('#back-btn').first()).toBeVisible()
  })

  test('detail page renders the tab strip', async ({ page }) => {
    const id = await discoverRemoteDeploymentId(page)
    test.skip(!id, 'No remote-deployment records in this environment')
    await navigateTo(page, id)
    // detail.vue:68 — MTab with size="small" and class="affixed-tab".
    // Ant Design MTab renders nav items as .ant-tabs-tab.
    const tabs = page.locator('.ant-tabs-tab')
    await expect(tabs.first()).toBeVisible({ timeout: 15000 })
    expect(await tabs.count()).toBeGreaterThanOrEqual(2)
  })

  test('analytics tab label is visible', async ({ page }) => {
    const id = await discoverRemoteDeploymentId(page)
    test.skip(!id, 'No remote-deployment records in this environment')
    await navigateTo(page, id)
    // detail.vue:190 — first tab is `tc('analytics')` → "Analytics".
    const analyticsTab = page
      .locator('.ant-tabs-tab')
      .filter({ hasText: /Analytics/i })
      .first()
    await expect(analyticsTab).toBeVisible({ timeout: 15000 })
  })

  // ── API Integration ──────────────────────────────────────────────────────

  test('detail GET API fires and returns 200', async ({ page }) => {
    const id = await discoverRemoteDeploymentId(page)
    test.skip(!id, 'No remote-deployment records in this environment')

    const responsePromise = page
      .waitForResponse(
        (resp) =>
          DETAIL_API_RE.test(resp.url()) &&
          resp.request().method() === 'GET',
        { timeout: 20000 }
      )
      .catch(() => null)

    await navigateTo(page, id)
    const response = await responsePromise
    expect(
      response,
      `GET /remotedeployment/${id} did not fire`
    ).not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  // ── Negative / Resilience (Industry Standard) ────────────────────────────

  test('invalid id does NOT render the detail surface', async ({ page }) => {
    // detail.vue:259 — on API failure, router.replace navigates back to the
    // list. Bad ids therefore must not stay on the detail URL.
    await navigateTo(page, '999999999')
    await page.waitForTimeout(3000)
    const url = page.url()
    // STRONG negative: either the SPA replaced URL away from the bad id, or
    // the FlotoLoadError is rendered. Anything else is a regression.
    const isOnBadDetail = new RegExp(
      `/remote-deployment/${CONFIG_TYPE}/999999999$`
    ).test(url)
    const loadErrorVisible = await page
      .locator('.floto-load-error, [class*="load-error"]')
      .first()
      .isVisible()
      .catch(() => false)
    expect(
      !isOnBadDetail || loadErrorVisible,
      `Bad id stayed on detail URL (${url}) and no error surface rendered`
    ).toBeTruthy()
  })

  // ── Console hygiene ──────────────────────────────────────────────────────

  test('detail page has no unexpected JavaScript errors', async ({ page }) => {
    const id = await discoverRemoteDeploymentId(page)
    test.skip(!id, 'No remote-deployment records in this environment')
    await assertNoJsErrors(page, () => navigateTo(page, id))
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Publish draft → "Publish deployment" button triggers confirm modal, then status flips to "Ready to Deploy"
// QA: Cancel deployment from action menu → status flips to "Cancelled"
// QA: Archive from action menu → record removed from list and detail redirects
// QA: Switching tabs (Analytics, Endpoint, Patches, Installation, Activity) loads correct content
// QA: Patches/Packages/Registry tab is configType-aware (only one of three appears)
// QA: Installation tab only visible for non-draft records
// QA: Refresh button triggers GET /remotedeployment/:id again and refreshes the active tab
// QA: Next/Previous navigation walks through neighbouring deployment IDs
