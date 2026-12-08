import { test, expect } from '@playwright/test'
import {
  navigateToUrl,
  assertNoJsErrors,
  discoverFolderAndCollection,
  MODULE_URL,
  PAGE_HEADER,
} from './ai-knowledge.fixture'

/**
 * SMOKE TESTS — Dev Owned
 *
 * Pins every ai-knowledge URL entry-point: the page loads, #app has real
 * content, and no unexpected JS errors leak. Plus a Browser-Refresh test per
 * route (SPA resilience — F5 must keep the user on the route with content).
 *
 * Routes (all under /admin):
 *   /admin/knowledge                          → folder list
 *   /admin/knowledge/:id                      → folder detail (collections)
 *   /admin/knowledge/:folderId/collection/:id → collection element
 *
 * Detail/collection routes need real ids — discovered from the list APIs in
 * beforeAll. If the seed env has no folders, those tests skip (never pass
 * vacuously).
 */
test.describe('AI Knowledge — Smoke (Authenticated)', () => {
  let folderId = null
  let collectionId = null

  test.beforeAll(async ({ browser }) => {
    const page = await browser.newPage()
    const ids = await discoverFolderAndCollection(page)
    folderId = ids.folderId
    collectionId = ids.collectionId
    await page.close()
  })

  // ── Folder list ────────────────────────────────────────────────────────────

  test('folder list route loads with content', async ({ page }) => {
    await navigateToUrl(page, MODULE_URL)
    await expect(page).toHaveURL(/\/admin\/knowledge$/)
    await expect(page.getByRole('heading', { name: PAGE_HEADER }).first()).toBeVisible()
  })

  test('folder list survives a browser refresh', async ({ page }) => {
    await navigateToUrl(page, MODULE_URL)
    await page.reload()
    await page.waitForLoadState('domcontentloaded')
    await page.waitForTimeout(1500)
    await expect(page).toHaveURL(/\/admin\/knowledge$/)
    await expect(page.getByRole('heading', { name: PAGE_HEADER }).first()).toBeVisible({
      timeout: 15000,
    })
  })

  test('folder list has no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateToUrl(page, MODULE_URL))
  })

  // ── Folder detail (collections) ─────────────────────────────────────────────

  test('folder detail route loads with content', async ({ page }) => {
    test.skip(!folderId, 'No seed folder available to open detail route')
    await navigateToUrl(page, `${MODULE_URL}/${folderId}`)
    await expect(page).toHaveURL(new RegExp(`/admin/knowledge/${folderId}$`))
    await expect(page.getByRole('heading', { name: PAGE_HEADER }).first()).toBeVisible()
  })

  test('folder detail survives a browser refresh', async ({ page }) => {
    test.skip(!folderId, 'No seed folder available to open detail route')
    await navigateToUrl(page, `${MODULE_URL}/${folderId}`)
    await page.reload()
    await page.waitForLoadState('domcontentloaded')
    await page.waitForTimeout(1500)
    await expect(page).toHaveURL(new RegExp(`/admin/knowledge/${folderId}$`))
    await expect(page.getByRole('link', { name: 'All Folders' }).first()).toBeVisible({
      timeout: 15000,
    })
  })

  test('folder detail has no unexpected JavaScript errors', async ({ page }) => {
    test.skip(!folderId, 'No seed folder available to open detail route')
    await assertNoJsErrors(page, () => navigateToUrl(page, `${MODULE_URL}/${folderId}`))
  })

  // ── Collection element ──────────────────────────────────────────────────────

  test('collection element route loads with content', async ({ page }) => {
    test.skip(!folderId || !collectionId, 'No seed collection available')
    await navigateToUrl(page, `${MODULE_URL}/${folderId}/collection/${collectionId}`)
    await expect(page).toHaveURL(
      new RegExp(`/admin/knowledge/${folderId}/collection/${collectionId}$`)
    )
    // STRONG: the element view exposes the Add Article action
    await expect(page.getByRole('button', { name: 'Add Article' }).first()).toBeVisible()
  })

  test('collection element survives a browser refresh', async ({ page }) => {
    test.skip(!folderId || !collectionId, 'No seed collection available')
    const url = `${MODULE_URL}/${folderId}/collection/${collectionId}`
    await navigateToUrl(page, url)
    await page.reload()
    await page.waitForLoadState('domcontentloaded')
    await page.waitForTimeout(1500)
    await expect(page).toHaveURL(
      new RegExp(`/admin/knowledge/${folderId}/collection/${collectionId}$`)
    )
    await expect(page.getByRole('button', { name: 'Add Article' }).first()).toBeVisible({
      timeout: 15000,
    })
  })

  test('collection element has no unexpected JavaScript errors', async ({ page }) => {
    test.skip(!folderId || !collectionId, 'No seed collection available')
    await assertNoJsErrors(page, () =>
      navigateToUrl(page, `${MODULE_URL}/${folderId}/collection/${collectionId}`)
    )
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Full create-folder → folder appears in grid with correct name
// QA: Create-collection inside folder → collection count increments
// QA: Article/File/Website CRUD inside a collection persists across reload
// QA: Website crawling wizard end-to-end → status reaches "Crawled"
