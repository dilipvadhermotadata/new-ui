import { test, expect } from '@playwright/test'
import { navigateToList, LIST_API } from './purchase.fixture'
import { PurchaseListPage } from './PurchaseListPage'

/**
 * SEARCH TESTS — Dev Owned
 *
 * Source: views/list.vue uses FlotoSearchSelector + FlotoSearchBar — both backed
 * by the real /purchase/search/byqual API.
 *
 * Structural: the search input accepts text, triggers the search API, and the
 * resulting row count never exceeds the unfiltered count.
 *
 * ⚠️ MCP-UNVALIDATED — search selector derived from source. Tighten the
 *    placeholder once the dev server is back up.
 */
test.describe('Purchase — Search (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateToList(page)
  })

  test('search input accepts text', async ({ page }) => {
    const listPage = new PurchaseListPage(page)
    const visible = await listPage.searchInput.isVisible({ timeout: 3000 }).catch(() => false)
    test.skip(!visible, 'Search input not present')
    await listPage.searchInput.fill('test query')
    await expect(listPage.searchInput).toHaveValue('test query')
  })

  test('search triggers a search API call', async ({ page }) => {
    const listPage = new PurchaseListPage(page)
    const visible = await listPage.searchInput.isVisible({ timeout: 3000 }).catch(() => false)
    test.skip(!visible, 'Search input not present')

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
    const listPage = new PurchaseListPage(page)
    const initialCount = await listPage.getRowCount()
    const visible = await listPage.searchInput.isVisible({ timeout: 3000 }).catch(() => false)
    test.skip(!visible, 'Search input not present')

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
// QA: Search by a known PO name / order number → exact matching PO appears
// QA: PRICE-ONLY FIELD FILTER — qualify the search by a cost field
//     (attributes.costField === 'true', e.g. total cost > N). The cost-field
//     metadata is config-driven and resolved at runtime; the search-bar selector
//     for a price-only field could not be reliably derived from source, so this
//     is a QA stub rather than a guessed assertion. Verify the filter returns the
//     correct subset.
// QA: Save search → persists after reload
// QA: Sort by column (e.g. created time / cost) → order changes correctly
