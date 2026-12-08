import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, SEARCH_API } from './response-template.fixture'
import { ResponseTemplateListPage } from './ResponseTemplateListPage'

/**
 * RESPONSE TEMPLATE — LIST PAGE TESTS (Dev Owned)
 *
 * Accuracy: source-derived selectors. Create/edit are inline drawers — opening
 *           them is verified here; deeper form validation lives in the create spec.
 *
 * List API: POST responsetemplate/search/byqual.
 */
test.describe('Response Template — List Page (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
    await new ResponseTemplateListPage(page).waitForControls()
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('list table container is visible', async ({ page }) => {
    const listPage = new ResponseTemplateListPage(page)
    await expect(listPage.table).toBeVisible()
  })

  test('search input is present and accepts input', async ({ page }) => {
    const listPage = new ResponseTemplateListPage(page)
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
    const listPage = new ResponseTemplateListPage(page)
    const responsePromise = page.waitForResponse(
      (resp) => resp.url().includes(SEARCH_API) && resp.request().method() === 'POST',
      { timeout: 15000 }
    ).catch(() => null)

    await listPage.search('test')
    const response = await responsePromise
    expect(response, 'Search did not trigger a list API call').not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  // ── Navigation (inline drawer — no working routes) ────────────────────────

  test('clicking "Create Response Template" opens the inline form drawer', async ({ page }) => {
    const listPage = new ResponseTemplateListPage(page)
    await expect(listPage.createButton).toBeVisible()
    await listPage.createButton.click()
    // STRONG: the drawer form's name field + submit button appear.
    await expect(page.locator('#name-input input').first()).toBeVisible()
    await expect(page.locator('#create-update-btn')).toBeVisible()
  })

  test('clicking a row name opens the inline edit drawer', async ({ page }) => {
    const listPage = new ResponseTemplateListPage(page)
    const rowCount = await listPage.getRowCount()
    test.skip(rowCount === 0, 'No response-template rows — create records to enable edit-drawer test')
    await listPage.rowNameLinks.first().click()
    // Same inline drawer, pre-filled — name input must be visible and non-empty.
    const nameInput = page.locator('#name-input input').first()
    await expect(nameInput).toBeVisible()
    await expect(nameInput).not.toHaveValue('')
  })

  test('page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Search by name → only matching templates shown
// QA: Create template → submit → appears in list with correct name
// QA: Edit template → change persists after reload
// QA: Toggle enabled switch → state persists
// QA: Delete template → confirmation dialog + removed from list
