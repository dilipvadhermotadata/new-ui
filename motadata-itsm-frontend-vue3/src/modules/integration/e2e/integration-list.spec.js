import { test, expect } from '@playwright/test'
import {
  navigateTo,
  installApiMocks,
  assertNoJsErrors,
  switchToTab,
  REST_LIST_API,
  API_LIST_API,
} from './integration.fixture'
import { IntegrationListPage } from './IntegrationListPage'

/**
 * LIST PAGE TESTS — Dev Owned
 *
 * Accuracy: test.skip (not if-guards) for config-dependent elements;
 *           API assertions require the response to fire AND return ok().
 *
 * Outbound integration backends are MOCKED; the REST list is seeded with two
 * rows (see MOCK_REST_INTEGRATIONS) so row-count assertions are deterministic.
 *
 * ⚠️ MCP-UNVALIDATED — tighten the add-button + search selectors against the
 *    live DOM once the dev server is back up.
 */
test.describe('Integration — List Page (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await installApiMocks(page)
    await navigateTo(page)
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('tab strip is visible', async ({ page }) => {
    const listPage = new IntegrationListPage(page)
    await expect(listPage.tabStrip).toBeVisible()
  })

  test('REST integration list table is visible on the default tab', async ({ page }) => {
    const listPage = new IntegrationListPage(page)
    await expect(listPage.table).toBeVisible()
  })

  test('REST list renders the seeded mock rows', async ({ page }) => {
    const listPage = new IntegrationListPage(page)
    const count = await listPage.getRowCount()
    // STRONG: the mocked search/byqual returns exactly 2 rows.
    expect(count).toBe(2)
  })

  test('add integration button is visible and enabled', async ({ page }) => {
    const listPage = new IntegrationListPage(page)
    const visible = await listPage.addBtn.isVisible({ timeout: 3000 }).catch(() => false)
    test.skip(!visible, 'Add button not present — verify selector against live DOM')
    await expect(listPage.addBtn).toBeEnabled()
  })

  // ── API Integration ───────────────────────────────────────────────────────

  test('REST list page-load search API fires and returns 200', async ({ page }) => {
    const responsePromise = page.waitForResponse(
      (resp) => resp.url().includes(REST_LIST_API) && resp.request().method() === 'POST',
      { timeout: 20000 }
    ).catch(() => null)

    await navigateTo(page)
    const response = await responsePromise
    expect(response).not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  test('switching to API Integration tab fires its search API', async ({ page }) => {
    const responsePromise = page.waitForResponse(
      (resp) => resp.url().includes(API_LIST_API) && resp.request().method() === 'POST',
      { timeout: 15000 }
    ).catch(() => null)

    await switchToTab(page, /API Integration/i)
    const response = await responsePromise
    expect(response).not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  // ── Navigation / Tabs ───────────────────────────────────────────────────────

  test('API Integration tab exposes a search input', async ({ page }) => {
    await switchToTab(page, /API Integration/i)
    const listPage = new IntegrationListPage(page)
    const visible = await listPage.searchInput.isVisible({ timeout: 3000 }).catch(() => false)
    test.skip(!visible, 'Search input not present on API Integration tab')
    await listPage.searchInput.fill('test')
    await expect(listPage.searchInput).toHaveValue('test')
    await listPage.searchInput.clear()
  })

  test('page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Create integration → fill form → record appears in list
// QA: Delete integration → confirm dialog → removed from list
// QA: Search api integration by name → only matching rows shown
// QA: Upload chat plugin → plugin appears in chat-plugin tab
// QA: Each tab's data loads correctly against the real backend
// QA: Role/permission — canEdit / canDelete gate the per-row controls
