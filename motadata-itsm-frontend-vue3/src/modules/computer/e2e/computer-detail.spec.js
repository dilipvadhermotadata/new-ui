import { test, expect } from '@playwright/test'
import {
  navigateTo,
  assertNoJsErrors,
  discoverComputerId,
  DETAIL_API_RE,
  CONFIG_TYPE,
} from './computer.fixture'

/**
 * DETAIL PAGE TESTS — Dev Owned
 *
 * Pins the Computer detail surface (canonical configType):
 *   - URL is reached
 *   - GET /computer/:id fires and returns 200
 *   - MTab strip renders (vulnerabilities / patches / installation / note —
 *     see components/detail.vue:216-242)
 *   - Negative: an invalid id replaces back to the list (detail.vue:274
 *     router.replace on the failed GET) — so the URL must NOT remain on the
 *     bogus detail path with a real record UI
 *
 * Source: src/modules/computer/views/view.vue + components/detail.vue
 */
test.describe('Computer — Detail Page (Authenticated)', () => {
  test.describe.configure({ timeout: 180_000 })

  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('detail page lands on the correct URL when a record exists', async ({
    page,
  }) => {
    const id = await discoverComputerId(page)
    test.skip(
      !id,
      'No endpoints in this environment — enroll an agent to enable this test'
    )
    await navigateTo(page, id)
    await expect(page).toHaveURL(
      new RegExp(`/computer/${CONFIG_TYPE}/${id}$`)
    )
  })

  test('detail page #app renders real content', async ({ page }) => {
    const id = await discoverComputerId(page)
    test.skip(!id, 'No endpoints in this environment')
    await navigateTo(page, id)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('detail page renders the MTab strip', async ({ page }) => {
    const id = await discoverComputerId(page)
    test.skip(!id, 'No endpoints in this environment')
    await navigateTo(page, id)
    // components/detail.vue:111 — MTab with size="small". Endpoint detail
    // surfaces multiple tabs (vulnerabilities / patches / installation / note).
    const tabs = page.locator('[role="tab"]')
    await expect(tabs.first()).toBeVisible({ timeout: 15000 })
    // STRONG: at least 2 tabs must render — proves the detail mounted.
    expect(await tabs.count()).toBeGreaterThan(1)
  })

  // ── API Integration ──────────────────────────────────────────────────────

  test('detail GET /computer/:id fires and returns 200', async ({ page }) => {
    const id = await discoverComputerId(page)
    test.skip(!id, 'No endpoints in this environment')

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
    expect(response, 'GET /computer/:id did not fire').not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  // ── Negative / Resilience (Industry Standard) ────────────────────────────

  test('invalid id does NOT render a real computer detail UI', async ({
    page,
  }) => {
    // detail.vue:274 — on the failed GET, router.replace navigates back to the
    // computer list. Either branch is acceptable; what must NOT happen is a
    // working detail (MTab strip) at the bogus id.
    await navigateTo(page, '999999999')
    await page.waitForTimeout(3000)
    const pathname = new URL(page.url()).pathname
    if (pathname === `/computer/${CONFIG_TYPE}/999999999`) {
      const tabCount = await page.locator('[role="tab"]').count()
      expect(
        tabCount,
        'Detail tabs rendered for a non-existent computer id'
      ).toBe(0)
    } else {
      expect(pathname).not.toBe(`/computer/${CONFIG_TYPE}/999999999`)
    }
  })

  // ── Console hygiene ──────────────────────────────────────────────────────

  test('detail page has no unexpected JavaScript errors', async ({ page }) => {
    const id = await discoverComputerId(page)
    test.skip(!id, 'No endpoints in this environment')
    await assertNoJsErrors(page, () => navigateTo(page, id))
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Vulnerabilities tab lists the CVEs detected on this endpoint
// QA: Patches tab lists missing/installed patches with correct counts
// QA: Installation tab renders deployment/install history
// QA: Note tab — add/edit a note and verify it persists
// QA: Scan-now / scan-vulnerability from the action menu trigger and complete
// QA: Back button returns to /computer/<configType> preserving list state
