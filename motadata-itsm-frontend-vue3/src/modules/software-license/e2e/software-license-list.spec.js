import { test, expect } from '@playwright/test'
import {
  navigateToList,
  assertNoJsErrors,
  openCreateDrawer,
  LIST_API,
} from './software-license.fixture'
import { SoftwareLicenseListPage } from './SoftwareLicenseListPage'

/**
 * LIST PAGE TESTS — Dev Owned
 *
 * views/list.vue is a FlotoCrudContainer (as-table) with a FlotoSearchBar and an
 * inline create/edit drawer. Create is opened from #add-software-license-btn — there
 * is no /create route, so the "create" navigation test asserts the drawer instead.
 *
 * Accuracy: config-dependent elements use test.skip (never silent if-guards);
 * the page-load API assertion requires the call to fire AND return 200.
 *
 * ⚠️ MCP-UNVALIDATED — selectors derived from source.
 */
test.describe('Software License — List Page (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateToList(page)
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('page header is visible', async ({ page }) => {
    const listPage = new SoftwareLicenseListPage(page)
    await expect(listPage.pageHeader).toBeVisible()
  })

  test('add software license button is visible and enabled', async ({ page }) => {
    const listPage = new SoftwareLicenseListPage(page)
    const visible = await listPage.addBtn.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Add button not visible — may require add permission')
    await expect(listPage.addBtn).toBeEnabled()
  })

  test('search input is present and accepts input', async ({ page }) => {
    const listPage = new SoftwareLicenseListPage(page)
    const visible = await listPage.searchInput.isVisible({ timeout: 3000 }).catch(() => false)
    test.skip(!visible, 'Search bar not present in this configuration')
    await listPage.searchInput.fill('test')
    await expect(listPage.searchInput).toHaveValue('test')
    await listPage.searchInput.clear()
  })

  test('list table is visible', async ({ page }) => {
    const listPage = new SoftwareLicenseListPage(page)
    await expect(listPage.table).toBeVisible()
  })

  // ── API Integration ───────────────────────────────────────────────────────

  test('page-load search API fires and returns 200', async ({ page }) => {
    const responsePromise = page.waitForResponse(
      (resp) =>
        resp.url().includes(LIST_API) && resp.request().method() === 'POST',
      { timeout: 20000 }
    ).catch(() => null)

    await navigateToList(page)
    const response = await responsePromise
    expect(response).not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  // ── Navigation ────────────────────────────────────────────────────────────

  test('add button opens the inline create drawer', async ({ page }) => {
    const listPage = new SoftwareLicenseListPage(page)
    const visible = await listPage.addBtn.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Add button not visible — may require add permission')
    const opened = await openCreateDrawer(page)
    expect(opened).toBeTruthy()
    // STRONG: drawer must expose its action buttons.
    await expect(listPage.drawerSubmitBtn).toBeVisible()
    await expect(listPage.drawerCancelBtn).toBeVisible()
  })

  test('drawer cancel closes the create drawer', async ({ page }) => {
    const listPage = new SoftwareLicenseListPage(page)
    const visible = await listPage.addBtn.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Add button not visible')
    const opened = await openCreateDrawer(page)
    test.skip(!opened, 'Create drawer did not open')
    await listPage.drawerCancelBtn.click()
    // STRONG: submit button must be gone once the drawer closes.
    await expect(listPage.drawerSubmitBtn).toBeHidden({ timeout: 5000 })
  })

  test('clicking a row navigates to detail page', async ({ page }) => {
    const listPage = new SoftwareLicenseListPage(page)
    const rowCount = await listPage.getRowCount()
    test.skip(rowCount === 0, 'No rows — create licenses to enable navigation test')
    await listPage.clickRow(0)
    // STRONG: numeric record ID must appear in the URL.
    await expect(page).toHaveURL(/\/software-license\/\d+/)
  })

  test('refresh triggers a new search API call', async ({ page }) => {
    const listPage = new SoftwareLicenseListPage(page)
    const refreshVisible = await listPage.refreshBtn.isVisible({ timeout: 3000 }).catch(() => false)
    test.skip(!refreshVisible, 'Refresh button not present')

    const responsePromise = page.waitForResponse(
      (resp) => resp.url().includes(LIST_API) && resp.request().method() === 'POST',
      { timeout: 15000 }
    ).catch(() => null)

    await listPage.refreshBtn.click()
    const response = await responsePromise
    expect(response).not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  test('page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateToList(page))
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Search by license name/type → verify only matching records shown
// QA: Create license via drawer → submit → record appears in list
// QA: Edit license via row pencil → values persist after save
// QA: Delete license → confirmation dialog → row removed from list
// QA: Column selector → toggling columns changes visible table columns
// QA: Export / Download → file generated with selected columns and data
// QA: Compliance counts (compliant / non-compliant) reflect actual allocations
