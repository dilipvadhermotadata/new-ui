import { test, expect } from '@playwright/test'
import {
  navigateToList,
  navigateToCreate,
  navigateToDetail,
  assertNoJsErrors,
  discoverIdFromApi,
} from './purchase.fixture'

/**
 * SMOKE TESTS — Dev Owned
 *
 * One question per test: does this route EXIST and RESPOND?
 * Accuracy: toHaveURL fails on wrong route; the JS-error assertion fails on any
 *           uncaught exception; the #app content check uses a 500-char floor to
 *           rule out blank / error pages.
 *
 * ⚠️ MCP-UNVALIDATED — selectors derived from source, not a live snapshot.
 */
test.describe('Purchase — Smoke (Authenticated)', () => {

  // ── List route ─────────────────────────────────────────────────────────────

  test('list page loads at correct URL', async ({ page }) => {
    await navigateToList(page)
    await expect(page).toHaveURL(/\/purchase(\/)?$/)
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
    await expect(page).toHaveURL(/\/purchase\/create/)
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
    test.skip(!id, 'No purchase orders in system — create at least one to enable this test')
    await navigateToDetail(page, id)
    await expect(page).toHaveURL(new RegExp(`/purchase/${id}`))
  })

  test('detail page has no JavaScript errors', async ({ page }) => {
    const id = await discoverIdFromApi(page)
    test.skip(!id, 'No purchase orders in system')
    await assertNoJsErrors(page, () => navigateToDetail(page, id))
  })
})

// ─── Browser refresh — Industry Standard SPA Resilience ───────────────────────
// Hard-reload every route. Catches store-hydration, route-guard, and
// bundle-splitting regressions that pure navigation tests miss.
test.describe('Purchase — Browser refresh (Authenticated)', () => {

  test('refreshing the list page stays on list with content', async ({ page }) => {
    await navigateToList(page)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/purchase(\/)?$/)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('refreshing the create page stays on create with the submit button', async ({ page }) => {
    await navigateToCreate(page)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/purchase\/create/)
    await expect(page.locator('button[type="submit"]').first()).toBeVisible()
  })

  test('refreshing the detail page stays on detail URL when a purchase exists', async ({ page }) => {
    const id = await discoverIdFromApi(page)
    test.skip(!id, 'No purchase orders in system')
    await navigateToDetail(page, id)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(new RegExp(`/purchase/${id}`))
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Deep-link to purchases in each status (ordered / received / closed / cancelled)
//     renders the correct action set (Cancel / Close / Action menu)
// QA: Edit route (/purchase/edit/:id) loads the populated form for an existing PO
