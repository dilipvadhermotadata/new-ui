import { test, expect } from '@playwright/test'
import { navigateToList, PATCH_SEARCH_API } from './patch.fixture'
import { PatchListPage } from './PatchListPage'

/**
 * SEARCH TESTS — Dev Owned
 *
 * The patch list renders a FlotoSearchBar AND a FlotoSearchSelector
 * (list.vue:26-36, 160-167). Both must surface and accept input. A change in
 * either widget triggers a re-fetch via /patch/search/byqual.
 */
test.describe('Patch — Search (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateToList(page)
  })

  test('search input is present, enabled, and editable', async ({ page }) => {
    const listPage = new PatchListPage(page)
    await expect(listPage.searchInput).toBeVisible()
    await expect(listPage.searchInput).toBeEnabled()

    await listPage.searchInput.fill('e2e-search-probe')
    await expect(listPage.searchInput).toHaveValue('e2e-search-probe')

    await listPage.searchInput.clear()
    await expect(listPage.searchInput).toHaveValue('')
  })

  test('search placeholder is a translated string, not a raw key', async ({
    page,
  }) => {
    const listPage = new PatchListPage(page)
    await expect(listPage.searchInput).toBeVisible()
    const placeholder = (await listPage.searchInput.getAttribute('placeholder')) || ''
    // STRONG: surface English word "search" and reject raw-key shape.
    expect(placeholder.toLowerCase()).toContain('search')
    expect(/^[a-z][a-z0-9_.-]+$/.test(placeholder)).toBeFalsy()
  })

  test('Refresh button triggers a fresh POST /patch/search/byqual', async ({
    page,
  }) => {
    const listPage = new PatchListPage(page)
    await expect(listPage.refreshBtn).toBeVisible()

    const responsePromise = page
      .waitForResponse(
        (resp) =>
          resp.url().includes(PATCH_SEARCH_API) &&
          resp.request().method() === 'POST',
        { timeout: 15000 }
      )
      .catch(() => null)

    await listPage.clickRefresh()
    const response = await responsePromise
    // STRONG: refresh must hit the search API.
    expect(response, 'Refresh did not trigger /patch/search/byqual').not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Selecting a saved search via FlotoSearchSelector applies its qualifications
// QA: Pin / unpin a saved search persists across reload
// QA: Search by patch attributes (severity, category, platform) filters correctly
