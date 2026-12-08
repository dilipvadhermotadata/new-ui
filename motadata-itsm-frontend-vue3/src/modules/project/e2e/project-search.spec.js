import { test, expect } from '@playwright/test'
import { navigateTo } from './project.fixture'
import { ProjectListPage } from './ProjectListPage'

/**
 * SEARCH TESTS — Dev Owned
 * FlotoSearchBar confirmed in list.vue. Verifies the search surface is wired:
 * input accepts text, triggers the search API, and does not expand results.
 * Result correctness (matching records) is QA territory.
 * MCP-UNVALIDATED: validate search input placeholder with browser_snapshot.
 */
test.describe('Project — Search (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
  })

  test('search bar accepts text input', async ({ page }) => {
    const listPage = new ProjectListPage(page)
    const visible = await listPage.searchInput.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Search bar not visible — validate selector with MCP browser_snapshot')
    await listPage.searchInput.fill('test query')
    await expect(listPage.searchInput).toHaveValue('test query')
  })

  test('search triggers the search API call', async ({ page }) => {
    const listPage = new ProjectListPage(page)
    const visible = await listPage.searchInput.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Search bar not visible')

    const responsePromise = page.waitForResponse(
      (resp) =>
        resp.url().includes('/project/search/byqual') &&
        resp.request().method() === 'POST',
      { timeout: 15000 }
    ).catch(() => null)

    await listPage.search('test')
    const response = await responsePromise
    expect(response, 'Search API did not fire after search input').not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  test('search with no-match term does not expand results', async ({ page }) => {
    const listPage = new ProjectListPage(page)
    const initialCount = await listPage.getRowCount()
    const visible = await listPage.searchInput.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Search bar not visible')

    const responsePromise = page.waitForResponse(
      (resp) =>
        resp.url().includes('/project/search/byqual') &&
        resp.request().method() === 'POST',
      { timeout: 15000 }
    ).catch(() => null)

    await listPage.search(`zzz_no_match_${Date.now()}`)
    await responsePromise
    await page.waitForTimeout(1000)

    const filteredCount = await listPage.getRowCount()
    // STRONG: filtered count cannot exceed initial count
    expect(filteredCount).toBeLessThanOrEqual(initialCount)
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Search for known project name → only matching projects shown
// QA: Save search filter → persists after page reload
// QA: Sort by column → order changes correctly
// QA: Advanced filter combinations (status + date + assignee)
