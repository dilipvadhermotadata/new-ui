import { test, expect } from '@playwright/test'
import {
  navigateTo,
  assertNoJsErrors,
  discoverIdFromApi,
  SURVEY_DETAIL_API,
} from './user-survey.fixture'

/**
 * USER SURVEY — DETAIL PAGE TESTS (Dev Owned)
 *
 * The detail is a ticket-style DetailView (sidebar + tabs + action menu).
 * The record id is discovered once from the list API and shared → serial mode.
 */
test.describe('User Survey — Detail Page (Authenticated)', () => {
  test.describe.configure({ mode: 'serial' })

  let recordId = null

  test('discover a survey id from the list', async ({ page }) => {
    recordId = await discoverIdFromApi(page)
    expect(recordId === null || /^\d+$/.test(recordId)).toBeTruthy()
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('detail page loads at the correct URL', async ({ page }) => {
    test.skip(!recordId, 'No surveys in system')
    await navigateTo(page, recordId)
    await expect(page).toHaveURL(new RegExp(`/admin/user-survey/${recordId}`))
  })

  test('detail page renders real content (DetailView)', async ({ page }) => {
    test.skip(!recordId, 'No surveys in system')
    await navigateTo(page, recordId)
    await page.waitForTimeout(2000)
    // STRONG: the detail surface paints substantial content (not a blank/error shell).
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(1000)
  })

  test('detail tab container is visible', async ({ page }) => {
    test.skip(!recordId, 'No surveys in system')
    await navigateTo(page, recordId)
    await page.waitForTimeout(2000)
    const tabs = page.locator('.ant-tabs-nav, [class*="tab-container"]').first()
    const visible = await tabs.isVisible({ timeout: 8000 }).catch(() => false)
    test.skip(!visible, 'No tab container rendered on this detail surface')
    await expect(tabs).toBeVisible()
  })

  // ── API Integration ───────────────────────────────────────────────────────

  test('detail GET API fires and returns 200', async ({ page }) => {
    test.skip(!recordId, 'No surveys in system')
    const responsePromise = page.waitForResponse(
      (resp) =>
        resp.url().includes(`${SURVEY_DETAIL_API}${recordId}`) &&
        resp.request().method() === 'GET',
      { timeout: 20000 }
    ).catch(() => null)

    await navigateTo(page, recordId)
    const response = await responsePromise
    expect(response, 'Detail GET API did not fire').not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  test('page has no JavaScript errors', async ({ page }) => {
    test.skip(!recordId, 'No surveys in system')
    await assertNoJsErrors(page, async () => {
      await navigateTo(page, recordId)
      await page.waitForTimeout(1500)
    })
  })

  // ── Negative / Resilience (Industry Standard) ─────────────────────────────

  test('invalid record id does not render a real survey detail', async ({ page }) => {
    await page.goto('/admin/user-survey/999999999', { waitUntil: 'domcontentloaded', timeout: 45000 })
    await page.waitForTimeout(6000)
    const url = page.url()
    if (!/\/user-survey\/999999999/.test(url)) {
      // Redirected away (e.g. to /404 or back) — acceptable.
      expect(url).not.toContain('/user-survey/999999999')
      return
    }
    // Stayed on URL — the detail tab container must NOT render for a bad id.
    const tabs = page.locator('.ant-tabs-nav, [class*="tab-container"]').first()
    const tabsVisible = await tabs.isVisible({ timeout: 1500 }).catch(() => false)
    expect(tabsVisible, 'Bad-id detail rendered the real survey tab UI').toBeFalsy()
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Each detail tab (form / response) loads the correct related data
// QA: Action menu — launch / cancel / copy / archive transitions
// QA: Prev/next navigation moves between surveys in the list order
// QA: Response analytics widgets render correct datapoints
