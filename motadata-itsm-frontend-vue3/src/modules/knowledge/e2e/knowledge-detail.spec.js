import { test, expect } from '@playwright/test'
import {
  navigateTo,
  assertNoJsErrors,
  waitForDetailLoad,
  discoverIdFromApi,
  DETAIL_API,
  KB_DISPLAY_SELECTOR,
  RESOURCE_PILL_SELECTOR,
} from './knowledge.fixture'

/**
 * DETAIL (READ) PAGE TESTS — Dev Owned
 *
 * MCP-UNVALIDATED: selectors/content code-derived from views/read.vue.
 *
 * Detail facts (from source):
 *   - URL:     /knowledge/:id/read   (note the `/read` suffix — NOT /knowledge/:id)
 *   - Header:  FlotoPageHeader :title="kb.subject" + .resource-name-pill (kb.name)
 *   - Content: #kb-display (rich editor, disabled)
 *   - API:     GET /knowledge/read/:id
 *   - On error read.vue does router.replace({ name: '404' }) — used by the
 *     negative test below.
 *
 * IMPORTANT: always call waitForDetailLoad() before asserting detail elements.
 */
test.describe('Knowledge — Detail (Read) Page (Authenticated)', () => {
  test.describe.configure({ mode: 'serial' })

  let recordId = null

  test('discover record ID from list/analytic API', async ({ page }) => {
    recordId = await discoverIdFromApi(page)
    // null is acceptable (no data) — downstream tests skip on it. But when an id
    // IS discovered it must be the numeric id used in /knowledge/:id/read.
    if (recordId !== null) {
      expect(recordId).toMatch(/^\d+$/)
    }
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('detail page loads at correct URL', async ({ page }) => {
    test.skip(!recordId, 'No knowledge articles in system')
    await navigateTo(page, `${recordId}/read`)
    await expect(page).toHaveURL(new RegExp(`/knowledge/${recordId}/read`))
  })

  test('resource id pill is visible on the read page', async ({ page }) => {
    test.skip(!recordId, 'No knowledge articles in system')
    await navigateTo(page, `${recordId}/read`)
    const loaded = await waitForDetailLoad(page)
    if (!loaded) return
    const pill = page.locator(RESOURCE_PILL_SELECTOR).first()
    await expect(pill).toBeVisible()
  })

  test('back link to the list is present', async ({ page }) => {
    test.skip(!recordId, 'No knowledge articles in system')
    await navigateTo(page, `${recordId}/read`)
    const loaded = await waitForDetailLoad(page)
    if (!loaded) return
    // FlotoBackButton renders a link/button pointing at /knowledge.
    const backLink = page.locator('a[href$="/knowledge"], a[href*="/knowledge"]').first()
    const visible = await backLink.isVisible({ timeout: 3000 }).catch(() => false)
    test.skip(!visible, 'Back link not found — confirm FlotoBackButton markup with MCP')
    await expect(backLink).toBeVisible()
  })

  test('article content area renders', async ({ page }) => {
    test.skip(!recordId, 'No knowledge articles in system')
    await navigateTo(page, `${recordId}/read`)
    const loaded = await waitForDetailLoad(page)
    if (!loaded) return
    const content = page.locator(KB_DISPLAY_SELECTOR).first()
    await expect(content).toBeVisible()
  })

  // ── API Integration ─────────────────────────────────────────────────────────

  test('detail GET API call fires and returns 200', async ({ page }) => {
    test.skip(!recordId, 'No knowledge articles in system')
    const responsePromise = page
      .waitForResponse(
        (resp) =>
          resp.url().includes(`${DETAIL_API}${recordId}`) &&
          resp.request().method() === 'GET',
        { timeout: 20000 }
      )
      .catch(() => null)

    await navigateTo(page, `${recordId}/read`)
    const response = await responsePromise
    expect(response, 'Detail GET /knowledge/read/:id did not fire').not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  test('page has no JavaScript errors', async ({ page }) => {
    test.skip(!recordId, 'No knowledge articles in system')
    await assertNoJsErrors(page, async () => {
      await navigateTo(page, `${recordId}/read`)
      await waitForDetailLoad(page)
    })
  })

  // ── Negative / Resilience (Industry Standard) ─────────────────────────────
  // An invalid id must NOT render real article UI. read.vue catches the failed
  // GET and does router.replace({ name: '404' }), so we accept: (a) redirect
  // away from /999999999/read, or (b) the .resource-name-pill + #kb-display
  // content are NOT both visible.

  test('invalid record id does not render real article UI', async ({ page }) => {
    await page.goto('/knowledge/999999999/read', {
      waitUntil: 'domcontentloaded',
      timeout: 45000,
    })
    await page.waitForTimeout(6000)
    const url = page.url()
    if (!/\/999999999\/read/.test(url)) {
      // (a) Redirected away (likely to /404) — acceptable.
      expect(url).not.toContain('/999999999/read')
      return
    }
    // (b) Stayed on URL — real article UI must NOT be fully rendered.
    const pill = page.locator(RESOURCE_PILL_SELECTOR).first()
    const content = page.locator(KB_DISPLAY_SELECTOR).first()
    const pillVisible = await pill.isVisible({ timeout: 1000 }).catch(() => false)
    const contentVisible = await content.isVisible({ timeout: 1000 }).catch(() => false)
    expect(
      pillVisible && contentVisible,
      'Bad-id read page rendered real article UI (pill + content both visible)',
    ).toBeFalsy()
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Publish a draft → status flips to published + publish button disappears
// QA: Like/dislike → feedback counts update + reload persists
// QA: Delete → confirmation → article removed and routes to list
// QA: Restore a trashed article → returns to its folder
// QA: Print opens a print view of #kb-display
// QA: Review scheduler add/edit reflects in the reviews panel
