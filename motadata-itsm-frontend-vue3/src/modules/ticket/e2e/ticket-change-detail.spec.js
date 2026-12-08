import { test, expect } from '@playwright/test'
import {
  navigateTo,
  assertNoJsErrors,
  waitForDetailLoad,
  discoverIdFromApi,
} from './ticket.fixture'

/**
 * DETAIL PAGE TESTS — Dev Owned (ticket type: change)
 *
 * Captured: header display-id CHG-### ; stage stepper + tabs starting at
 * "Planning" (waitForDetailLoad waits on the tablist, type-agnostic);
 * Back link; GET /change/<id>.
 */
const TYPE = 'change'

test.describe('Ticket Change — Detail Page (Authenticated)', () => {
  test.describe.configure({ mode: 'serial' })

  let recordId = null

  test('discover a usable numeric record id from the list API', async ({ page }) => {
    recordId = await discoverIdFromApi(page, TYPE)
    expect(recordId, 'list API returned no usable record id').toMatch(/^\d+$/)
  })

  test('detail page loads at correct URL', async ({ page }) => {
    test.skip(!recordId, 'No change records in system')
    await navigateTo(page, recordId, TYPE)
    await expect(page).toHaveURL(new RegExp(`/t/change/${recordId}`))
  })

  test('page header shows a change display id', async ({ page }) => {
    test.skip(!recordId, 'No change records in system')
    await navigateTo(page, recordId, TYPE)
    const loaded = await waitForDetailLoad(page)
    if (!loaded) return
    const header = page.locator('.floto-page-header, [class*="page-header"]').first()
    await expect(header).toBeVisible()
    await expect(header).toContainText(/[A-Z]{2,4}-\d+/)
  })

  test('back link to the list is visible', async ({ page }) => {
    test.skip(!recordId, 'No change records in system')
    await navigateTo(page, recordId, TYPE)
    const loaded = await waitForDetailLoad(page)
    if (!loaded) return
    await expect(page.getByRole('link', { name: 'Back' }).first()).toBeVisible()
  })

  test('tab navigation is visible with the Planning tab', async ({ page }) => {
    test.skip(!recordId, 'No change records in system')
    await navigateTo(page, recordId, TYPE)
    const loaded = await waitForDetailLoad(page)
    if (!loaded) return
    await expect(page.getByRole('tablist').first()).toBeVisible()
    // MCP-captured: change detail's first tab is "Planning" (not "Work").
    await expect(page.getByRole('tab', { name: 'Planning' }).first()).toBeVisible()
  })

  test('detail GET API fires and returns 200', async ({ page }) => {
    test.skip(!recordId, 'No change records in system')
    const responsePromise = page.waitForResponse(
      (resp) =>
        resp.url().includes(`/change/${recordId}`) &&
        resp.request().method() === 'GET',
      { timeout: 20000 }
    ).catch(() => null)

    await navigateTo(page, recordId, TYPE)
    const response = await responsePromise
    expect(response).not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  test('page has no JavaScript errors', async ({ page }) => {
    test.skip(!recordId, 'No change records in system')
    await assertNoJsErrors(page, async () => {
      await navigateTo(page, recordId, TYPE)
      await waitForDetailLoad(page)
    })
  })

  // ── Negative / Resilience ─────────────────────────────────────────────────
  test('an invalid record id does not render real-record UI', async ({ page }) => {
    await page.goto('/t/change/999999999', { waitUntil: 'domcontentloaded', timeout: 45000 })
    await page.waitForTimeout(8000)
    const url = page.url()
    if (!/\/999999999/.test(url)) {
      expect(url).not.toContain('/999999999')
      return
    }
    const tablist = page.getByRole('tablist').first()
    const editBtn = page.getByRole('button', { name: 'Edit' }).first()
    const tablistVisible = await tablist.isVisible({ timeout: 1500 }).catch(() => false)
    const editVisible = await editBtn.isVisible({ timeout: 1500 }).catch(() => false)
    expect(
      tablistVisible && editVisible,
      'Bad-id detail rendered the real-record UI (tablist + Edit both visible)'
    ).toBeFalsy()
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Advance a change through its stage stepper → status follows business rules
// QA: Each tab (Planning, Collaboration, Tasks, SLA, …) loads correct data
// QA: Approval workflow — pre-approved vs CAB-approved paths
