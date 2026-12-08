import { test, expect } from '@playwright/test'
import { navigateToList, assertNoJsErrors, LIST_API } from './access-scope.fixture'
import { AccessScopeListPage } from './AccessScopeListPage'

/**
 * LIST PAGE TESTS — Dev Owned
 *
 * The list is FlotoCrudContainer (as-table) inside an AdminPage, with a left
 * module MTab and a toolbar holding search + filter + "Add Custom Scope".
 *
 * Accuracy: test.skip (not if-guards) for config/data-dependent elements; the
 *           page-load API assertion proves the list actually queried the backend.
 *
 * ⚠️ MCP-UNVALIDATED — selectors derived from source. Tighten search placeholder,
 *    tab labels, and the Add button text against the live DOM.
 */
test.describe('Custom Scope — List Page (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateToList(page)
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('module tabs are rendered', async ({ page }) => {
    const listPage = new AccessScopeListPage(page)
    // At least the default (request) module tab is always present.
    const tabCount = await listPage.moduleTabs.count()
    expect(tabCount).toBeGreaterThan(0)
    await expect(listPage.moduleTabs.first()).toBeVisible()
  })

  test('search input is present and accepts input', async ({ page }) => {
    const listPage = new AccessScopeListPage(page)
    const visible = await listPage.searchInput.isVisible({ timeout: 3000 }).catch(() => false)
    test.skip(!visible, 'Search box not present in this configuration')
    await expect(listPage.searchInput).toBeEnabled()
    await listPage.searchInput.fill('test')
    await expect(listPage.searchInput).toHaveValue('test')
    await listPage.searchInput.clear()
  })

  test('filter dropdown trigger is present and enabled', async ({ page }) => {
    const listPage = new AccessScopeListPage(page)
    await expect(listPage.filterBtn).toBeVisible()
    await expect(listPage.filterBtn).toBeEnabled()
  })

  test('"Add Custom Scope" button is present and enabled', async ({ page }) => {
    const listPage = new AccessScopeListPage(page)
    await expect(listPage.addBtn).toBeVisible()
    await expect(listPage.addBtn).toBeEnabled()
  })

  test('list container is visible', async ({ page }) => {
    const listPage = new AccessScopeListPage(page)
    await expect(listPage.table).toBeVisible()
  })

  // ── API Integration ─────────────────────────────────────────────────────────

  test('page-load search API fires and returns 200', async ({ page }) => {
    const responsePromise = page
      .waitForResponse(
        (resp) => resp.url().includes(LIST_API) && resp.request().method() === 'POST',
        { timeout: 20000 }
      )
      .catch(() => null)

    await navigateToList(page)
    const response = await responsePromise
    expect(response).not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  // ── Navigation ──────────────────────────────────────────────────────────────

  test('"Add Custom Scope" navigates to the create form', async ({ page }) => {
    const listPage = new AccessScopeListPage(page)
    await listPage.addBtn.click()
    await page.waitForLoadState('domcontentloaded')
    await expect(page).toHaveURL(/\/admin\/access-scope\/create/)
  })

  test('name link navigates to the edit form when a record exists', async ({ page }) => {
    const listPage = new AccessScopeListPage(page)
    const rowCount = await listPage.getRowCount()
    test.skip(rowCount === 0, 'No rows — create a custom scope to enable navigation test')
    await listPage.clickFirstEditLink()
    await expect(page).toHaveURL(/\/admin\/access-scope\/edit\/\d+/)
  })

  // ── Row controls ──────────────────────────────────────────────────────────

  test('enabled toggle switches match row count when rows exist', async ({ page }) => {
    const listPage = new AccessScopeListPage(page)
    const rowCount = await listPage.getRowCount()
    test.skip(rowCount === 0, 'No data rows — create a custom scope to enable this test')
    const switchCount = await listPage.enabledSwitches.count()
    expect(switchCount).toBe(rowCount)
  })

  test('page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateToList(page))
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Search by name → only matching scopes shown
// QA: Filter Enabled / Disabled → list count changes correctly
// QA: Toggle the enabled switch → scope persists disabled/enabled on reload
// QA: Duplicate (copy) action → create form pre-filled with "Copy of <name>"
// QA: Delete a scope (canDelete) → confirm dialog → removed from list
// QA: Asset-module secondary tabs return the correct per-asset-type scope set
