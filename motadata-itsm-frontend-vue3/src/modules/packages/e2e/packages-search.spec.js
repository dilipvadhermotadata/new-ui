import { test, expect } from '@playwright/test'
import { navigateTo } from './packages.fixture'
import { PackagesListPage } from './PackagesListPage'

/**
 * SEARCH BAR TESTS — Dev Owned
 *
 * The list page mounts a FlotoSearchBar with `:allow-keywords="false"` which
 * disables free-text search. The bar requires the user to pick a field from
 * a dropdown first, then enter a value — so pressing Enter on the raw input
 * does NOT trigger the search API. Dev coverage here is limited to the
 * structural surface of the input itself: it exists, is interactive, and has
 * the expected translated placeholder. Field-selection + criteria-driven
 * search behaviour belongs to QA.
 */
test.describe('Packages — Search Bar (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
  })

  test('search input is visible and accepts text input', async ({ page }) => {
    const listPage = new PackagesListPage(page)
    await expect(listPage.searchInput).toBeVisible()
    await expect(listPage.searchInput).toBeEnabled()
    await listPage.searchInput.fill('test query')
    // STRONG: value must round-trip.
    await expect(listPage.searchInput).toHaveValue('test query')
    await listPage.searchInput.clear()
    await expect(listPage.searchInput).toHaveValue('')
  })

  test('search input placeholder is the translated English label', async ({
    page,
  }) => {
    const listPage = new PackagesListPage(page)
    // STRONG: this exact placeholder was captured via prior live MCP. If it
    // changes, the test fails loudly so the POM stays in sync.
    await expect(listPage.searchInput).toHaveAttribute(
      'placeholder',
      'Select field to search...'
    )
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Click search input → field-selection dropdown opens with the supported field list.
// QA: Pick a field + value → list filters to matching rows + search API fires.
// QA: Saved-search workflow (toggled off in this module via :allow-save-search="false").
// QA: Search by displayName "contains" → returns expected case-insensitive matches.
// QA: Clearing criteria restores the full list with the original row count.
