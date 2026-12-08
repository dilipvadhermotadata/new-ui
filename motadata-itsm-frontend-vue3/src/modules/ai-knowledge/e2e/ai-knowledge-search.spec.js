import { test, expect } from '@playwright/test'
import {
  navigateToUrl,
  discoverFolderAndCollection,
  MODULE_URL,
  SEARCH_PLACEHOLDER,
} from './ai-knowledge.fixture'

/**
 * SEARCH TESTS — Dev Owned
 *
 * Both the folder list and the folder detail mount a FlotoSearchBar with the
 * placeholder "Select field to search...". These tests verify the search
 * surface is present and accepts input on each level. (Actual filtering of
 * results is a QA correctness concern — see stubs below.)
 */
const SEARCH = `input[placeholder="${SEARCH_PLACEHOLDER}"]`

test.describe('AI Knowledge — Search (Authenticated)', () => {
  let folderId = null

  test.beforeAll(async ({ browser }) => {
    const page = await browser.newPage()
    const ids = await discoverFolderAndCollection(page)
    folderId = ids.folderId
    await page.close()
  })

  test('folder list search bar is present and accepts input', async ({ page }) => {
    await navigateToUrl(page, MODULE_URL)
    const search = page.locator(SEARCH).first()
    await expect(search).toBeVisible()
    await expect(search).toBeEnabled()
    await search.fill('laptop')
    await expect(search).toHaveValue('laptop')
    await search.clear()
  })

  test('folder list search bar exposes the field-select filter ("All")', async ({ page }) => {
    await navigateToUrl(page, MODULE_URL)
    await expect(page.getByRole('button', { name: 'All' }).first()).toBeVisible()
  })

  test('folder detail search bar is present and accepts input', async ({ page }) => {
    test.skip(!folderId, 'No seed folder available')
    await navigateToUrl(page, `${MODULE_URL}/${folderId}`)
    const search = page.locator(SEARCH).first()
    await expect(search).toBeVisible()
    await search.fill('kb')
    await expect(search).toHaveValue('kb')
    await search.clear()
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Search "laptop" on folder list → only folders matching the term remain
// QA: Search inside a folder → only matching collections remain
// QA: Clearing search restores the full result set
// QA: Field-select filter changes which attribute the keyword matches against
