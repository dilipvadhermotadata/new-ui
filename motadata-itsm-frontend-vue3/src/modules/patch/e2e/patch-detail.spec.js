import { test, expect } from '@playwright/test'
import {
  navigateTo,
  assertNoJsErrors,
  discoverPatchId,
  PATCH_DETAIL_API_RE,
} from './patch.fixture'

/**
 * DETAIL PAGE TESTS — Dev Owned
 *
 * Pins the patch detail surface:
 *   - URL with a real ID resolves
 *   - GET /patch/:id fires
 *   - Negative: an absurd id does not render a real record (view.vue replaces
 *     to /patch when the API errors — see components/detail.vue:286-289)
 *
 * Source: src/modules/patch/views/view.vue +
 *         src/modules/patch/components/detail.vue
 */
test.describe('Patch — Detail Page (Authenticated)', () => {
  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('detail page lands at /patch/:id when a record exists', async ({
    page,
  }) => {
    const id = await discoverPatchId(page)
    test.skip(!id, 'No patches in this environment')
    await navigateTo(page, id)
    await expect(page).toHaveURL(new RegExp(`/patch/${id}(\\?|$)`))
  })

  test('detail page #app renders real content', async ({ page }) => {
    const id = await discoverPatchId(page)
    test.skip(!id, 'No patches in this environment')
    await navigateTo(page, id)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  // ── API Integration ───────────────────────────────────────────────────────

  test('detail GET /patch/:id fires and returns 200', async ({ page }) => {
    const id = await discoverPatchId(page)
    test.skip(!id, 'No patches in this environment')

    const responsePromise = page
      .waitForResponse(
        (resp) =>
          PATCH_DETAIL_API_RE.test(resp.url()) &&
          resp.request().method() === 'GET',
        { timeout: 20000 }
      )
      .catch(() => null)

    await navigateTo(page, id)
    const response = await responsePromise
    expect(response, 'GET /patch/:id did not fire').not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  // ── Negative / Resilience ─────────────────────────────────────────────────

  test('invalid id does NOT render a real patch detail UI', async ({
    page,
  }) => {
    // components/detail.vue catches the failed GET and `router.replace`s back
    // to the list (see line 286-289). Either way, the resulting URL must NOT
    // remain on /patch/<absurd-id> as a working detail page.
    await page.goto('/patch/999999999', { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(3500)
    const pathname = new URL(page.url()).pathname
    // STRONG: either we got redirected away from the bad id, or the page
    // exists but with no detail-tab content. Both prove "no false detail UI".
    if (pathname === '/patch/999999999') {
      // Still on the bad URL — make sure no tab pane has rendered the
      // resource content. The MTab is only mounted when patch.id is set,
      // so its absence proves the detail did not render.
      const tabPaneCount = await page.locator('.ant-tabs-tabpane').count()
      expect(
        tabPaneCount,
        'Detail tabs rendered for a non-existent patch id'
      ).toBe(0)
    } else {
      // Got redirected — the most common branch on this codebase.
      expect(pathname).not.toBe('/patch/999999999')
    }
  })

  // ── Console hygiene ──────────────────────────────────────────────────────

  test('detail page has no unexpected JavaScript errors', async ({ page }) => {
    const id = await discoverPatchId(page)
    test.skip(!id, 'No patches in this environment')
    await assertNoJsErrors(page, () => navigateTo(page, id))
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Tab switching — endpoint / affectedProducts / vulnerabilities / installation / activity / superseded all load their data
// QA: Approve / Decline flow on approved & not_approved patches updates approvalStatus and triggers refresh
// QA: Publish action on a draft manual patch transitions status to published
// QA: Audit trail tab shows the create / approve / publish events in order
// QA: Previous / Next navigation walks the list order without losing scroll context
// QA: Archive action removes the patch from the list and pops detail back
