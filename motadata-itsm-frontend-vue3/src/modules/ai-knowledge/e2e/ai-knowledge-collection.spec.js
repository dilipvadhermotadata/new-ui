import { test, expect } from '@playwright/test'
import {
  navigateToUrl,
  assertNoJsErrors,
  discoverFolderAndCollection,
  ELEMENT_LIST_API,
  COLLECTION_DETAIL_API,
  MODULE_URL,
} from './ai-knowledge.fixture'

/**
 * COLLECTION ELEMENT PAGE TESTS — Dev Owned
 *
 * The collection-element route
 * (/admin/knowledge/:folderId/collection/:id) is a FlotoFixedView detail page
 * showing a collection's Articles / Files / Websites (accordion tabs) plus a
 * "Test Collections" retrieval panel and Add Article / Website / Files actions.
 *
 * Accuracy: real folder + collection ids discovered from the list APIs;
 * test.skip when seed data is absent (never if-guards). Includes a negative
 * test for an invalid collection id.
 */
test.describe('AI Knowledge — Collection Element (Authenticated)', () => {
  let folderId = null
  let collectionId = null

  test.beforeAll(async ({ browser }) => {
    const page = await browser.newPage()
    const ids = await discoverFolderAndCollection(page)
    folderId = ids.folderId
    collectionId = ids.collectionId
    await page.close()
  })

  test.beforeEach(async ({ page }) => {
    test.skip(!folderId || !collectionId, 'No seed collection available')
    await navigateToUrl(page, `${MODULE_URL}/${folderId}/collection/${collectionId}`)
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('a valid collection renders a non-empty title header', async ({ page }) => {
    // Contrast with the negative test: a real collection shows its name in the h4.
    const title = (await page.locator('h4').first().innerText().catch(() => '')).trim()
    expect(title.length).toBeGreaterThan(0)
  })

  test('Add Article / Add Website / Add Files actions are present', async ({ page }) => {
    await expect(page.getByRole('button', { name: 'Add Article' }).first()).toBeVisible()
    await expect(page.getByRole('button', { name: 'Add Website' }).first()).toBeVisible()
    await expect(page.getByRole('button', { name: 'Add Files' }).first()).toBeVisible()
  })

  test('Test Collections retrieval panel renders with query input and controls', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Test Collections' }).first()).toBeVisible()
    await expect(page.getByRole('textbox', { name: 'Enter your query here' }).first()).toBeVisible()
    await expect(page.getByRole('button', { name: 'Retrieve' }).first()).toBeVisible()
    await expect(page.getByRole('button', { name: 'Reset' }).first()).toBeVisible()
  })

  test('query input accepts text', async ({ page }) => {
    const query = page.getByRole('textbox', { name: 'Enter your query here' }).first()
    await query.fill('how to reset password')
    await expect(query).toHaveValue('how to reset password')
    await query.clear()
  })

  // ── API Integration ───────────────────────────────────────────────────────

  test('collection detail API (GET collection by id) fires and returns 200', async ({ page }) => {
    const responsePromise = page.waitForResponse(
      (resp) =>
        resp.url().includes(`${COLLECTION_DETAIL_API}${collectionId}`) &&
        resp.request().method() === 'GET',
      { timeout: 20000 }
    ).catch(() => null)

    await navigateToUrl(page, `${MODULE_URL}/${folderId}/collection/${collectionId}`)
    const response = await responsePromise
    expect(response).not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  test('element list API (knowledge search) fires and returns 200', async ({ page }) => {
    const responsePromise = page.waitForResponse(
      (resp) => resp.url().includes(ELEMENT_LIST_API) && resp.request().method() === 'POST',
      { timeout: 20000 }
    ).catch(() => null)

    await navigateToUrl(page, `${MODULE_URL}/${folderId}/collection/${collectionId}`)
    const response = await responsePromise
    expect(response).not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  // ── Navigation ────────────────────────────────────────────────────────────

  test('back button returns to the previous (folder detail) route', async ({ page }) => {
    // goBack() is router.back(), so build real history: folder detail → collection.
    await navigateToUrl(page, `${MODULE_URL}/${folderId}`)
    await navigateToUrl(page, `${MODULE_URL}/${folderId}/collection/${collectionId}`)
    // The header back affordance is the chevron-left icon button before the title.
    const back = page.locator('button:has(.fa-chevron-left)').first()
    await expect(back).toBeVisible()
    await back.click()
    await page.waitForTimeout(1000)
    // STRONG: router.back() returns to the folder detail route
    await expect(page).toHaveURL(new RegExp(`/admin/knowledge/${folderId}$`))
  })

  // ── Negative / Resilience ───────────────────────────────────────────────────

  test('invalid collection id loads no collection (empty title)', async ({ page }) => {
    await navigateToUrl(page, `${MODULE_URL}/${folderId}/collection/999999999`)
    await page.waitForTimeout(2000)
    // The page chrome (Test Collections panel) is static and always renders, but a
    // bogus id resolves to no collection — the title header stays blank. A valid
    // collection renders its name here (asserted in the happy-path test below).
    const title = (await page.locator('h4').first().innerText().catch(() => '')).trim()
    expect(title).toBe('')
  })

  // ── Console Hygiene ─────────────────────────────────────────────────────────

  test('collection element has no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () =>
      navigateToUrl(page, `${MODULE_URL}/${folderId}/collection/${collectionId}`)
    )
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Add Article drawer → article saved and appears under the Articles accordion
// QA: Add Website + crawl → website reaches "Crawled" status
// QA: Add Files upload → file appears under the Files accordion
// QA: Retrieve with a real query → relevant chunks returned and ranked by score
// QA: Top-K / Scope-Threshold changes affect retrieval results
