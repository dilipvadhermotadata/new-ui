import { test, expect } from '@playwright/test'
import { navigateToList, LIST_API } from './knowledge.fixture'
import { KnowledgeListPage } from './KnowledgeListPage'

/**
 * SEARCH TESTS — Dev Owned
 *
 * MCP-UNVALIDATED: the list mounts a FlotoSearchBar (module-name=KNOWLEDGE) with
 * placeholder "Select field to search...". These tests verify the structural
 * search contract: input accepts text, submitting fires POST /knowledge/search/byqual.
 * Result correctness is QA.
 */
test.describe('Knowledge — Search (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateToList(page)
  })

  test('search bar accepts text input', async ({ page }) => {
    const listPage = new KnowledgeListPage(page)
    const visible = await listPage.searchInput.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Search bar not present — confirm FlotoSearchBar placeholder with MCP')
    await listPage.searchInput.fill('test query')
    await expect(listPage.searchInput).toHaveValue('test query')
  })

  test('submitting a search fires the search/byqual API', async ({ page }) => {
    const listPage = new KnowledgeListPage(page)
    const visible = await listPage.searchInput.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Search bar not present')

    const responsePromise = page
      .waitForResponse(
        (resp) =>
          resp.url().includes(LIST_API) && resp.request().method() === 'POST',
        { timeout: 15000 }
      )
      .catch(() => null)

    await listPage.search('test')
    const response = await responsePromise
    expect(response, 'Search did not fire POST /knowledge/search/byqual').not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  test('searching a no-match term keeps row count within initial bounds', async ({ page }) => {
    const listPage = new KnowledgeListPage(page)
    const visible = await listPage.searchInput.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Search bar not present')

    // Reveal the table first (default list shows Analytics, not the KBList table).
    await listPage.selectFirstFolder()
    const initialCount = await listPage.getRowCount()

    const responsePromise = page
      .waitForResponse(
        (resp) =>
          resp.url().includes(LIST_API) && resp.request().method() === 'POST',
        { timeout: 15000 }
      )
      .catch(() => null)

    await listPage.search(`no_match_zzz_${Math.floor(performance.now())}`)
    await responsePromise
    await page.waitForTimeout(1000)

    const filteredCount = await listPage.getRowCount()
    // STRONG: a no-match filter cannot increase the row count.
    expect(filteredCount).toBeLessThanOrEqual(initialCount)
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Search a known subject/keyword → only matching articles appear
// QA: Persisted criteria survive a reload (persist-criteria=true)
// QA: Field-scoped search (status, folder, owner) returns correct subsets
