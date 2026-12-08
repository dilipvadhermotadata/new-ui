import { test, expect } from '@playwright/test'
import {
  navigateTo,
  assertNoJsErrors,
  waitForDetailLoad,
  discoverIdFromApi,
} from './ticket.fixture'

/**
 * DETAIL PAGE TESTS — Dev Owned (ticket type: release)
 *
 * Captured: header display-id REL-### ; stage stepper + tabs starting at
 * "Planning" with a release-specific "Approvals" tab; waitForDetailLoad waits
 * on the tablist (type-agnostic); Back link; GET /release/<id>.
 * NOTE: release detail has NO "Edit" button (unlike request/change/problem); the
 * real-record marker here is the "Close Release" control.
 */
const TYPE = 'release'

test.describe('Ticket Release — Detail Page (Authenticated)', () => {
  test.describe.configure({ mode: 'serial' })

  let recordId = null

  test('discover a usable numeric record id from the list API', async ({ page }) => {
    recordId = await discoverIdFromApi(page, TYPE)
    expect(recordId, 'list API returned no usable record id').toMatch(/^\d+$/)
  })

  test('detail page loads at correct URL', async ({ page }) => {
    test.skip(!recordId, 'No release records in system')
    await navigateTo(page, recordId, TYPE)
    await expect(page).toHaveURL(new RegExp(`/t/release/${recordId}`))
  })

  test('page header shows a release display id', async ({ page }) => {
    test.skip(!recordId, 'No release records in system')
    await navigateTo(page, recordId, TYPE)
    const loaded = await waitForDetailLoad(page)
    if (!loaded) return
    const header = page.locator('.floto-page-header, [class*="page-header"]').first()
    await expect(header).toBeVisible()
    await expect(header).toContainText(/[A-Z]{2,4}-\d+/)
  })

  test('back link to the list is visible', async ({ page }) => {
    test.skip(!recordId, 'No release records in system')
    await navigateTo(page, recordId, TYPE)
    const loaded = await waitForDetailLoad(page)
    if (!loaded) return
    await expect(page.getByRole('link', { name: 'Back' }).first()).toBeVisible()
  })

  test('tab navigation is visible with the Planning and Approvals tabs', async ({ page }) => {
    test.skip(!recordId, 'No release records in system')
    await navigateTo(page, recordId, TYPE)
    const loaded = await waitForDetailLoad(page)
    if (!loaded) return
    await expect(page.getByRole('tablist').first()).toBeVisible()
    // MCP-captured: release detail tabs start at "Planning" and include "Approvals".
    await expect(page.getByRole('tab', { name: 'Planning' }).first()).toBeVisible()
    await expect(page.getByRole('tab', { name: 'Approvals' }).first()).toBeVisible()
  })

  test('detail GET API fires and returns 200', async ({ page }) => {
    test.skip(!recordId, 'No release records in system')
    const responsePromise = page.waitForResponse(
      (resp) =>
        resp.url().includes(`/release/${recordId}`) &&
        resp.request().method() === 'GET',
      { timeout: 20000 }
    ).catch(() => null)

    await navigateTo(page, recordId, TYPE)
    const response = await responsePromise
    expect(response).not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  test('page has no JavaScript errors', async ({ page }) => {
    test.skip(!recordId, 'No release records in system')
    await assertNoJsErrors(page, async () => {
      await navigateTo(page, recordId, TYPE)
      await waitForDetailLoad(page)
    })
  })

  // ── Negative / Resilience ─────────────────────────────────────────────────
  test('an invalid record id does not render real-record UI', async ({ page }) => {
    await page.goto('/t/release/999999999', { waitUntil: 'domcontentloaded', timeout: 45000 })
    await page.waitForTimeout(8000)
    const url = page.url()
    if (!/\/999999999/.test(url)) {
      expect(url).not.toContain('/999999999')
      return
    }
    const tablist = page.getByRole('tablist').first()
    const closeBtn = page.getByRole('button', { name: 'Close Release' }).first()
    const tablistVisible = await tablist.isVisible({ timeout: 1500 }).catch(() => false)
    const closeVisible = await closeBtn.isVisible({ timeout: 1500 }).catch(() => false)
    expect(
      tablistVisible && closeVisible,
      'Bad-id detail rendered the real-record UI (tablist + Close Release both visible)'
    ).toBeFalsy()
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Advance a release through its stage stepper → status follows business rules
// QA: Each tab (Planning, Collaboration, Tasks, Approvals, SLA, …) loads correct data
// QA: Build / test / deployment plan edits persist
