import { test, expect } from '@playwright/test'
import {
  navigateToUrl,
  assertNoJsErrors,
  discoverFolderAndCollection,
  COLLECTION_LIST_API,
  MODULE_URL,
  SEARCH_PLACEHOLDER,
  CREATE_COLLECTION_LABEL,
  ALL_FOLDERS_LABEL,
} from './ai-knowledge.fixture'

/**
 * FOLDER DETAIL PAGE TESTS — Dev Owned
 *
 * The folder detail (/admin/knowledge/:id) lists the collections inside a
 * folder as cards (`.knowledge-card`). It has a breadcrumb back to "All
 * Folders", a "Create Collection" drawer, and a search bar. A collection card
 * click drills into the collection-element route.
 *
 * Accuracy: real folder id discovered from the folder-list API; test.skip when
 * seed data is absent (never if-guards). Includes a negative test for an
 * invalid folder id.
 */
const CARD = '.knowledge-card'

test.describe('AI Knowledge — Folder Detail / Collections (Authenticated)', () => {
  let folderId = null

  test.beforeAll(async ({ browser }) => {
    const page = await browser.newPage()
    const ids = await discoverFolderAndCollection(page)
    folderId = ids.folderId
    await page.close()
  })

  test.beforeEach(async ({ page }) => {
    test.skip(!folderId, 'No seed folder available')
    await navigateToUrl(page, `${MODULE_URL}/${folderId}`)
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('breadcrumb back to All Folders is present and points to the list', async ({ page }) => {
    const allFolders = page.getByRole('link', { name: ALL_FOLDERS_LABEL }).first()
    await expect(allFolders).toBeVisible()
    await expect(allFolders).toHaveAttribute('href', /\/admin\/knowledge$/)
  })

  test('Create Collection button is visible and enabled', async ({ page }) => {
    const btn = page.getByRole('button', { name: CREATE_COLLECTION_LABEL }).first()
    await expect(btn).toBeVisible()
    await expect(btn).toBeEnabled()
  })

  test('search input is present and accepts input', async ({ page }) => {
    const searchInput = page.locator(`input[placeholder="${SEARCH_PLACEHOLDER}"]`).first()
    const visible = await searchInput.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Search bar not present in this configuration')
    await searchInput.fill('test')
    await expect(searchInput).toHaveValue('test')
    await searchInput.clear()
  })

  // ── API Integration ───────────────────────────────────────────────────────

  test('collection list API fires and returns 200 on the folder detail', async ({ page }) => {
    const responsePromise = page.waitForResponse(
      (resp) => resp.url().includes(COLLECTION_LIST_API) && resp.request().method() === 'POST',
      { timeout: 20000 }
    ).catch(() => null)

    await navigateToUrl(page, `${MODULE_URL}/${folderId}`)
    const response = await responsePromise
    expect(response).not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  // ── Navigation ────────────────────────────────────────────────────────────

  test('clicking a collection card drills into the collection-element route', async ({ page }) => {
    await page.waitForTimeout(2000)
    const count = await page.locator(CARD).count()
    test.skip(count === 0, 'Folder has no collections — seed data required')
    await page.locator(CARD).first().click()
    await page.waitForLoadState('domcontentloaded')
    // STRONG: collection click target is the nested collection route
    await expect(page).toHaveURL(/\/admin\/knowledge\/\d+\/collection\/\d+$/)
  })

  test('breadcrumb "All Folders" navigates back to the folder list', async ({ page }) => {
    await page.getByRole('link', { name: ALL_FOLDERS_LABEL }).first().click()
    await page.waitForLoadState('domcontentloaded')
    await expect(page).toHaveURL(/\/admin\/knowledge$/)
  })

  // ── Negative / Resilience ───────────────────────────────────────────────────

  test('invalid folder id does not render a populated collection grid', async ({ page }) => {
    await navigateToUrl(page, `${MODULE_URL}/999999999`)
    // The breadcrumb chrome may render, but no real collection cards should appear
    await page.waitForTimeout(2000)
    const count = await page.locator(CARD).count()
    expect(count).toBe(0)
  })

  // ── Console Hygiene ─────────────────────────────────────────────────────────

  test('folder detail has no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateToUrl(page, `${MODULE_URL}/${folderId}`))
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Create collection with valid name → new card appears with "0 Articles/Websites/Files"
// QA: Toggle collection Status switch → state persists on reload
// QA: Move-to-folder action relocates a collection to another folder
// QA: Collection action menu → rename / delete updates the grid
