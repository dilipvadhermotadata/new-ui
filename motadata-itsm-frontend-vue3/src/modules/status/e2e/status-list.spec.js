import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, LIST_API } from './status.fixture'
import { StatusListPage } from './StatusListPage'

/**
 * STATUS — LIST PAGE TESTS (Dev Owned)
 *
 * Accuracy: source-derived selectors. Add is an inline popover (opened here);
 *           deeper form validation lives in status-create.spec.js.
 *
 * List-load API: POST /<module>/status/search/byqual.
 */
test.describe('Status — List Page (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
    await new StatusListPage(page).waitForList()
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('module tabs are visible', async ({ page }) => {
    const listPage = new StatusListPage(page)
    await expect(listPage.moduleTabs).toBeVisible()
  })

  test('"Add Status" trigger is visible', async ({ page }) => {
    const listPage = new StatusListPage(page)
    await expect(listPage.addTrigger).toBeVisible()
  })

  test('status items render for the request module', async ({ page }) => {
    const listPage = new StatusListPage(page)
    // Request always seeds default statuses (Open / Resolved / Closed …).
    const count = await listPage.getItemCount()
    expect(count, 'No status items rendered for request').toBeGreaterThan(0)
  })

  // ── API Integration ───────────────────────────────────────────────────────

  test('page-load list API (POST status/search/byqual) fires and returns 200', async ({ page }) => {
    const responsePromise = page.waitForResponse(
      (resp) => resp.url().includes(LIST_API) && resp.request().method() === 'POST',
      { timeout: 20000 }
    ).catch(() => null)

    await navigateTo(page)
    const response = await responsePromise
    expect(response, 'Status list API did not fire').not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  // ── Navigation (inline popover — no route) ────────────────────────────────

  test('clicking "Add Status" opens the inline popover form', async ({ page }) => {
    const listPage = new StatusListPage(page)
    await expect(listPage.addTrigger).toBeVisible()
    await listPage.addTrigger.click()
    // STRONG: the popover form's name field + save button appear.
    await expect(page.locator('#name-input input').first()).toBeVisible()
    await expect(page.locator('#save-btn').first()).toBeVisible()
  })

  test('page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Module-tab switch → status list reloads for that module
// QA: Add status → new status appears in the list
// QA: Edit status name/color inline → persists after reload
// QA: Mark default → previous default unset; reorder (drag) persists
// QA: Closed/Resolved system statuses pinned to the disabled section
