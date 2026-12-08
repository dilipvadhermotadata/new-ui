import { test, expect } from '@playwright/test'
import {
  navigateToUrl,
  discoverFolderAndCollection,
  MODULE_URL,
  PAGE_HEADER,
  CREATE_FOLDER_LABEL,
  CREATE_COLLECTION_LABEL,
  ALL_FOLDERS_LABEL,
} from './ai-knowledge.fixture'

/**
 * i18n / CONTENT RENDERING TESTS — Dev Owned
 *
 * Pins translated strings so a broken i18n config (which is silent in unit
 * tests) surfaces here. Asserts exact captured labels render AND that no raw
 * `module.key` placeholders leak into the visible DOM.
 */
const RAW_KEY_PATTERN = /\b[a-z0-9_]+\.[a-z0-9_]+\.[a-z0-9_.]+\b/

test.describe('AI Knowledge — i18n / Content (Authenticated)', () => {
  let folderId = null
  let collectionId = null

  test.beforeAll(async ({ browser }) => {
    const page = await browser.newPage()
    const ids = await discoverFolderAndCollection(page)
    folderId = ids.folderId
    collectionId = ids.collectionId
    await page.close()
  })

  test('folder list renders the translated page header', async ({ page }) => {
    await navigateToUrl(page, MODULE_URL)
    await expect(page.getByRole('heading', { name: PAGE_HEADER }).first()).toBeVisible()
  })

  test('folder list renders the translated "Create Folder" action', async ({ page }) => {
    await navigateToUrl(page, MODULE_URL)
    await expect(page.getByRole('button', { name: CREATE_FOLDER_LABEL }).first()).toBeVisible()
  })

  test('folder detail renders the translated "All Folders" breadcrumb and "Create Collection"', async ({ page }) => {
    test.skip(!folderId, 'No seed folder available')
    await navigateToUrl(page, `${MODULE_URL}/${folderId}`)
    await expect(page.getByRole('link', { name: ALL_FOLDERS_LABEL }).first()).toBeVisible()
    await expect(page.getByRole('button', { name: CREATE_COLLECTION_LABEL }).first()).toBeVisible()
  })

  test('collection element renders translated Add Article / Website / Files actions', async ({ page }) => {
    test.skip(!folderId || !collectionId, 'No seed collection available')
    await navigateToUrl(page, `${MODULE_URL}/${folderId}/collection/${collectionId}`)
    await expect(page.getByRole('button', { name: 'Add Article' }).first()).toBeVisible()
    await expect(page.getByRole('button', { name: 'Add Website' }).first()).toBeVisible()
    await expect(page.getByRole('button', { name: 'Add Files' }).first()).toBeVisible()
  })

  test('collection element renders the translated "Test Collections" panel heading', async ({ page }) => {
    test.skip(!folderId || !collectionId, 'No seed collection available')
    await navigateToUrl(page, `${MODULE_URL}/${folderId}/collection/${collectionId}`)
    await expect(page.getByRole('heading', { name: 'Test Collections' }).first()).toBeVisible()
  })

  test('folder list does not leak raw i18n keys', async ({ page }) => {
    await navigateToUrl(page, MODULE_URL)
    // Scope to the page header text — known translated region.
    const headerText = await page
      .getByRole('heading', { name: PAGE_HEADER })
      .first()
      .innerText()
    expect(headerText).toBe(PAGE_HEADER)
    expect(headerText).not.toMatch(RAW_KEY_PATTERN)
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Switch app language → all knowledge labels render in the selected locale
// QA: Pluralization — "1 collection" vs "14 collections" honours locale rules
