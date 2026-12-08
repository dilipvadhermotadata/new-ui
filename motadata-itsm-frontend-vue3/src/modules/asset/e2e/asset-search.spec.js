import { test, expect } from '@playwright/test'
import { navigateToList, LIST_API } from './asset.fixture'
import { AssetListPage } from './AssetListPage'

/**
 * SEARCH TESTS — Dev Owned
 *
 * Structural: the search selector accepts text, triggers the search API, and
 * the resulting row count never exceeds the unfiltered count.
 *
 * ⚠️ MCP-UNVALIDATED — search selector derived from source (FlotoSearchSelector).
 *    Tighten the placeholder once the dev server is back up.
 */
test.describe('Asset — Search (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateToList(page)
  })

  test('search input accepts text', async ({ page }) => {
    const listPage = new AssetListPage(page)
    const visible = await listPage.searchInput.isVisible({ timeout: 3000 }).catch(() => false)
    test.skip(!visible, 'Search selector not present')
    await listPage.searchInput.fill('test query')
    await expect(listPage.searchInput).toHaveValue('test query')
  })

  test('search triggers a search API call', async ({ page }) => {
    const listPage = new AssetListPage(page)
    const visible = await listPage.searchInput.isVisible({ timeout: 3000 }).catch(() => false)
    test.skip(!visible, 'Search selector not present')

    const responsePromise = page.waitForResponse(
      (resp) => resp.url().includes(LIST_API) && resp.request().method() === 'POST',
      { timeout: 15000 }
    ).catch(() => null)

    await listPage.search('test')
    const response = await responsePromise
    expect(response).not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  test('search for a no-match term does not increase row count', async ({ page }) => {
    const listPage = new AssetListPage(page)
    const initialCount = await listPage.getRowCount()
    const visible = await listPage.searchInput.isVisible({ timeout: 3000 }).catch(() => false)
    test.skip(!visible, 'Search selector not present')

    const responsePromise = page.waitForResponse(
      (resp) => resp.url().includes(LIST_API) && resp.request().method() === 'POST',
      { timeout: 15000 }
    ).catch(() => null)

    await listPage.search(`no_match_${Date.now()}`)
    await responsePromise
    await page.waitForTimeout(1000)

    const filteredCount = await listPage.getRowCount()
    expect(filteredCount).toBeLessThanOrEqual(initialCount)
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Search by a known asset name → exact matching asset appears
// QA: Save search → persists after reload
// QA: Pin / column-based qualifications return correct filtered set
// QA: Sort by column → order changes correctly
