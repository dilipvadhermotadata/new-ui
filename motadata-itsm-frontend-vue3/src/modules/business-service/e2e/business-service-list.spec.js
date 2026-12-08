import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, SEARCH_API } from './business-service.fixture'
import { BusinessServiceListPage } from './BusinessServiceListPage'

/**
 * BUSINESS SERVICE — LIST PAGE TESTS (Dev Owned)
 *
 * Accuracy: real source-derived selectors. Create/edit are inline drawers —
 *           opening them is verified here (drawer form appears); deeper form
 *           validation lives in business-service-create.spec.js.
 *
 * List API: POST /businessservice/search/byqual.
 */
test.describe('Business Service — List Page (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
    await new BusinessServiceListPage(page).waitForControls()
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('list table container is visible', async ({ page }) => {
    const listPage = new BusinessServiceListPage(page)
    await expect(listPage.table).toBeVisible()
  })

  test('search input is present and accepts input', async ({ page }) => {
    const listPage = new BusinessServiceListPage(page)
    await expect(listPage.searchInput).toBeVisible()
    await listPage.searchInput.fill('test')
    await expect(listPage.searchInput).toHaveValue('test')
    await listPage.searchInput.clear()
  })

  // ── API Integration ───────────────────────────────────────────────────────

  test('page-load list API fires and returns 200', async ({ page }) => {
    const responsePromise = page.waitForResponse(
      (resp) => resp.url().includes(SEARCH_API) && resp.request().method() === 'POST',
      { timeout: 20000 }
    ).catch(() => null)

    await navigateTo(page)
    const response = await responsePromise
    expect(response, 'List search API did not fire').not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  test('search triggers a new list API call', async ({ page }) => {
    const listPage = new BusinessServiceListPage(page)
    const responsePromise = page.waitForResponse(
      (resp) => resp.url().includes(SEARCH_API) && resp.request().method() === 'POST',
      { timeout: 15000 }
    ).catch(() => null)

    await listPage.search('test')
    const response = await responsePromise
    expect(response, 'Search did not trigger a list API call').not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  // ── Navigation (inline drawers — no routes) ───────────────────────────────

  test('clicking "Create Business Service" opens the inline form drawer', async ({ page }) => {
    const listPage = new BusinessServiceListPage(page)
    await expect(listPage.createButton).toBeVisible()
    await listPage.createButton.click()
    // STRONG: the drawer form's name field appears (and submit button).
    await expect(page.locator('#name-input input').first()).toBeVisible()
    await expect(page.locator('#create-update-btn')).toBeVisible()
  })

  test('clicking a row name opens the inline edit drawer', async ({ page }) => {
    const listPage = new BusinessServiceListPage(page)
    const rowCount = await listPage.getRowCount()
    test.skip(rowCount === 0, 'No business-service rows — create records to enable edit-drawer test')
    await listPage.rowNameLinks.first().click()
    // Same inline drawer, pre-filled — name input must be visible and non-empty.
    const nameInput = page.locator('#name-input input').first()
    await expect(nameInput).toBeVisible()
    await expect(nameInput).not.toHaveValue('')
  })

  // ── Data state ──────────────────────────────────────────────────────────────

  test('row count matches the rendered name links', async ({ page }) => {
    const listPage = new BusinessServiceListPage(page)
    const rowCount = await listPage.getRowCount()
    test.skip(rowCount === 0, 'No business-service rows in this environment')
    const linkCount = await listPage.rowNameLinks.count()
    expect(linkCount).toBe(rowCount)
  })

  test('page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Search by name → only matching services shown
// QA: Create service → submit → appears in list with correct name/description
// QA: Edit service → change persists after reload
// QA: Delete service → confirmation dialog + removed from list
