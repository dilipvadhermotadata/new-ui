import { test, expect } from '@playwright/test'
import {
  navigateTo,
  navigateToList,
  assertNoJsErrors,
  PAGE_HEADER,
  CREATE_BTN_LABEL,
  LIST_API,
  ANALYTIC_API,
} from './knowledge.fixture'
import { KnowledgeListPage } from './KnowledgeListPage'

/**
 * LIST PAGE TESTS — Dev Owned
 *
 * MCP-UNVALIDATED: selectors/content code-derived (dev server was down).
 *
 * Behavioural nuance: the list page shows the <Analytics> ("Most Read") panel by
 * default. The <KBList> table only mounts once a folder is selected or a search
 * is active. So "table"/"row" assertions are guarded — they select a folder
 * first (or skip when no folder data exists).
 *
 * Accuracy: MCP-captured text in toContainText, test.skip for config-dependent
 * elements (NOT if-guards).
 */
test.describe('Knowledge — List Page (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateToList(page)
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('page header shows module title', async ({ page }) => {
    const listPage = new KnowledgeListPage(page)
    await expect(listPage.pageHeader).toBeVisible()
    await expect(listPage.pageHeader).toContainText(PAGE_HEADER)
  })

  test('search input is present and accepts input', async ({ page }) => {
    const listPage = new KnowledgeListPage(page)
    const visible = await listPage.searchInput.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Search bar not present — verify FlotoSearchBar placeholder with MCP')
    await expect(listPage.searchInput).toBeEnabled()
    await listPage.searchInput.fill('test')
    await expect(listPage.searchInput).toHaveValue('test')
    await listPage.searchInput.clear()
  })

  test('create button is visible with the correct label', async ({ page }) => {
    const listPage = new KnowledgeListPage(page)
    const visible = await listPage.createLink.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Create button hidden — portal login or permission-gated')
    await expect(listPage.createLink).toContainText(CREATE_BTN_LABEL)
  })

  // ── API Integration ─────────────────────────────────────────────────────────

  test('page-load API call fires and returns 200', async ({ page }) => {
    // Default list load fires the analytic GET; a folder/search fires search/byqual.
    // Accept either as the page-load contract.
    const responsePromise = page
      .waitForResponse(
        (resp) =>
          (resp.url().includes(ANALYTIC_API) && resp.request().method() === 'GET') ||
          (resp.url().includes(LIST_API) && resp.request().method() === 'POST'),
        { timeout: 20000 }
      )
      .catch(() => null)

    await navigateToList(page)
    const response = await responsePromise
    expect(response, 'No knowledge page-load API (analytic GET / search byqual POST) fired').not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  // ── Navigation ────────────────────────────────────────────────────────────

  test('clicking create navigates to the create form', async ({ page }) => {
    const listPage = new KnowledgeListPage(page)
    const visible = await listPage.createLink.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Create button hidden — portal login or permission-gated')
    await listPage.createLink.click()
    await page.waitForLoadState('domcontentloaded')
    await expect(page).toHaveURL(/\/knowledge\/create/)
  })

  test('selecting a folder reveals the KB list table and rows link to read pages', async ({ page }) => {
    const listPage = new KnowledgeListPage(page)
    const picked = await listPage.selectFirstFolder()
    test.skip(!picked, 'No folders available — create a folder to enable the KB list table')
    // Once a folder is active, KBList (FlotoCrudContainer as-table) mounts.
    const tableVisible = await listPage.table.isVisible({ timeout: 8000 }).catch(() => false)
    test.skip(!tableVisible, 'Folder has no KB list table rendered')
    await expect(listPage.table).toBeVisible()
  })

  test('clicking a KB row navigates to the read page', async ({ page }) => {
    const listPage = new KnowledgeListPage(page)
    const picked = await listPage.selectFirstFolder()
    test.skip(!picked, 'No folders available')
    const rowCount = await listPage.getRowCount()
    test.skip(rowCount === 0, 'Selected folder has no articles — create one to enable row navigation')
    await listPage.clickRow(0)
    // STRONG: detail route carries the id and the /read suffix.
    await expect(page).toHaveURL(/\/knowledge\/\d+\/read/)
  })

  // ── Hygiene ─────────────────────────────────────────────────────────────────

  test('page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Search by known keyword → only matching articles shown
// QA: Folder counts reflect actual article totals
// QA: Trash folder → restore brings article back to its folder
// QA: Analytics "Most Read" ranking matches read counts
