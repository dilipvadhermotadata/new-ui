import { test, expect } from '@playwright/test'
import {
  navigateToList,
  navigateToCreate,
  navigateToDetail,
  assertNoJsErrors,
  discoverIdFromApi,
} from './asset.fixture'

/**
 * SMOKE TESTS — Dev Owned
 *
 * One question per test: does this route EXIST and RESPOND?
 * Accuracy: toHaveURL fails on wrong route; JS-error assertion fails on any
 *           uncaught exception; #app content uses a 500-char floor to rule out
 *           blank / error pages.
 *
 * ⚠️ MCP-UNVALIDATED — selectors derived from source, not a live snapshot.
 */
test.describe('Asset — Smoke (Authenticated)', () => {

  // ── List route ─────────────────────────────────────────────────────────────

  test('list page loads at correct URL', async ({ page }) => {
    await navigateToList(page)
    await expect(page).toHaveURL(/\/asset\/asset_hardware/)
  })

  test('list page #app renders real content', async ({ page }) => {
    await navigateToList(page)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('list page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateToList(page))
  })

  // ── Create route ─────────────────────────────────────────────────────────

  test('create page loads at correct URL', async ({ page }) => {
    await navigateToCreate(page)
    await expect(page).toHaveURL(/\/asset\/create/)
  })

  test('create page #app renders real content', async ({ page }) => {
    await navigateToCreate(page)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('create page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateToCreate(page))
  })

  // ── Detail route ─────────────────────────────────────────────────────────

  test('detail page loads at correct URL', async ({ page }) => {
    const id = await discoverIdFromApi(page)
    test.skip(!id, 'No assets in system — create at least one to enable this test')
    await navigateToDetail(page, id)
    await expect(page).toHaveURL(new RegExp(`/asset/asset_hardware/${id}`))
  })

  test('detail page has no JavaScript errors', async ({ page }) => {
    const id = await discoverIdFromApi(page)
    test.skip(!id, 'No assets in system')
    await assertNoJsErrors(page, () => navigateToDetail(page, id))
  })
})

// ─── Browser refresh — Industry Standard SPA Resilience ───────────────────────
// Hard-reload every route. Catches store-hydration, route-guard, and
// bundle-splitting regressions that pure navigation tests miss.
test.describe('Asset — Browser refresh (Authenticated)', () => {

  test('refreshing the list page stays on list with content', async ({ page }) => {
    await navigateToList(page)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/asset\/asset_hardware/)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('refreshing the create page stays on create with form', async ({ page }) => {
    await navigateToCreate(page)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/asset\/create/)
    await expect(page.locator('#add-btn')).toBeVisible()
  })

  test('refreshing the detail page stays on detail URL when an asset exists', async ({ page }) => {
    const id = await discoverIdFromApi(page)
    test.skip(!id, 'No assets in system')
    await navigateToDetail(page, id)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(new RegExp(`/asset/asset_hardware/${id}`))
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Switch assetType (software / non-IT / consumable) → correct list loads
// QA: Software-meter route renders meter data for software assets
// QA: Deep-link to a managed vs unmanaged asset renders the right detail layout
