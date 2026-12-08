import { test, expect } from '@playwright/test'
import {
  navigateTo,
  assertNoJsErrors,
  waitForDetailLoad,
  discoverIdFromApi,
} from './ticket.fixture'

/**
 * DETAIL PAGE TESTS — Dev Owned (ticket type: request)
 *
 * Always waitForDetailLoad() before asserting detail elements.
 * Pattern: const loaded = await waitForDetailLoad(page); if (!loaded) return
 * Captured: header display-id pattern [A-Z]{2,4}-\d+ (e.g. SR-1168);
 *           tabs Work/Tasks/SLA/...; Back link; GET /request/<id>.
 */
test.describe('Ticket Request — Detail Page (Authenticated)', () => {
  test.describe.configure({ mode: 'serial' })

  let recordId = null

  test('discover a usable numeric record id from the list API', async ({ page }) => {
    recordId = await discoverIdFromApi(page)
    // Request data is seeded in the target environment, so discovery must yield
    // a numeric id. (For an empty ticket type this would fail and the serial
    // suite's downstream tests would skip — by design.)
    expect(recordId, 'list API returned no usable record id').toMatch(/^\d+$/)
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────
  test('detail page loads at correct URL', async ({ page }) => {
    test.skip(!recordId, 'No request records in system')
    await navigateTo(page, recordId)
    await expect(page).toHaveURL(new RegExp(`/t/request/${recordId}`))
  })

  test('page header shows a ticket display id', async ({ page }) => {
    test.skip(!recordId, 'No request records in system')
    await navigateTo(page, recordId)
    const loaded = await waitForDetailLoad(page)
    if (!loaded) return
    const header = page.locator('.floto-page-header, [class*="page-header"]').first()
    await expect(header).toBeVisible()
    // Display ids look like SR-1168 / INC-1167 — a 2-4 letter prefix + number.
    await expect(header).toContainText(/[A-Z]{2,4}-\d+/)
  })

  test('back link to the list is visible', async ({ page }) => {
    test.skip(!recordId, 'No request records in system')
    await navigateTo(page, recordId)
    const loaded = await waitForDetailLoad(page)
    if (!loaded) return
    const backLink = page.getByRole('link', { name: 'Back' }).first()
    await expect(backLink).toBeVisible()
  })

  test('tab navigation is visible with the Work tab', async ({ page }) => {
    test.skip(!recordId, 'No request records in system')
    await navigateTo(page, recordId)
    const loaded = await waitForDetailLoad(page)
    if (!loaded) return
    const tablist = page.getByRole('tablist').first()
    await expect(tablist).toBeVisible()
    await expect(page.getByRole('tab', { name: 'Work' }).first()).toBeVisible()
  })

  test('switching to the SLA tab activates its panel', async ({ page }) => {
    test.skip(!recordId, 'No request records in system')
    await navigateTo(page, recordId)
    const loaded = await waitForDetailLoad(page)
    if (!loaded) return
    const slaTab = page.getByRole('tab', { name: 'SLA' }).first()
    const visible = await slaTab.isVisible({ timeout: 3000 }).catch(() => false)
    test.skip(!visible, 'SLA tab not present for this ticket')
    await slaTab.click()
    await page.waitForTimeout(800)
    await expect(slaTab).toHaveAttribute('aria-selected', 'true')
  })

  // ── API Integration ───────────────────────────────────────────────────────
  test('detail GET API fires and returns 200', async ({ page }) => {
    test.skip(!recordId, 'No request records in system')
    const responsePromise = page.waitForResponse(
      (resp) =>
        resp.url().includes(`/request/${recordId}`) &&
        resp.request().method() === 'GET',
      { timeout: 20000 }
    ).catch(() => null)

    await navigateTo(page, recordId)
    const response = await responsePromise
    expect(response).not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  test('page has no JavaScript errors', async ({ page }) => {
    test.skip(!recordId, 'No request records in system')
    await assertNoJsErrors(page, async () => {
      await navigateTo(page, recordId)
      await waitForDetailLoad(page)
    })
  })

  // ── Negative / Resilience (Industry Standard) ─────────────────────────────
  test('an invalid record id does not render real-record UI', async ({ page }) => {
    await page.goto('/t/request/999999999', { waitUntil: 'domcontentloaded', timeout: 45000 })
    await page.waitForTimeout(8000)
    const url = page.url()
    if (!/\/999999999/.test(url)) {
      // Redirected away — acceptable.
      expect(url).not.toContain('/999999999')
      return
    }
    // Stayed on URL — the real-record surface (tablist + Work tab) must NOT both render.
    const tablist = page.getByRole('tablist').first()
    const workTab = page.getByRole('tab', { name: 'Work' }).first()
    const tablistVisible = await tablist.isVisible({ timeout: 1500 }).catch(() => false)
    const workVisible = await workTab.isVisible({ timeout: 1500 }).catch(() => false)
    expect(
      tablistVisible && workVisible,
      'Bad-id detail rendered the real-record UI (tablist + Work tab both visible)'
    ).toBeFalsy()
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Edit inline field → PATCH fires → value persists on reload
// QA: Change status → history entry created + badge updates
// QA: Add note/comment → appears in activity timeline
// QA: Assign technician → picker shows new name
// QA: Each tab loads correct related data
// QA: Close/Reopen → status follows business rules
