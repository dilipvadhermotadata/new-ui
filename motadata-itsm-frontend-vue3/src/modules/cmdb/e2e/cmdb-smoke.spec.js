import { test, expect } from '@playwright/test'
import {
  navigateToList,
  navigateToCreate,
  navigateToDetail,
  assertNoJsErrors,
  discoverIdFromApi,
} from './cmdb.fixture'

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
test.describe('CMDB — Smoke (Authenticated)', () => {

  // ── List route ─────────────────────────────────────────────────────────────

  test('list page loads at correct URL', async ({ page }) => {
    await navigateToList(page)
    await expect(page).toHaveURL(/\/cmdb\/cmdb/)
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
    await expect(page).toHaveURL(/\/cmdb\/cmdb\/create/)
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
    test.skip(!id, 'No CIs in system — create at least one to enable this test')
    await navigateToDetail(page, id)
    await expect(page).toHaveURL(new RegExp(`/cmdb/cmdb/${id}`))
  })

  test('detail page has no JavaScript errors', async ({ page }) => {
    const id = await discoverIdFromApi(page)
    test.skip(!id, 'No CIs in system')
    await assertNoJsErrors(page, () => navigateToDetail(page, id))
  })
})

// ─── Browser refresh — Industry Standard SPA Resilience ───────────────────────
// Hard-reload every route. Catches store-hydration, route-guard, and
// bundle-splitting regressions that pure navigation tests miss.
test.describe('CMDB — Browser refresh (Authenticated)', () => {

  test('refreshing the list page stays on list with content', async ({ page }) => {
    await navigateToList(page)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/cmdb\/cmdb/)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('refreshing the create page stays on create with form', async ({ page }) => {
    await navigateToCreate(page)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/cmdb\/cmdb\/create/)
    await expect(page.locator('#add-btn')).toBeVisible()
  })

  test('refreshing the detail page stays on detail URL when a CI exists', async ({ page }) => {
    const id = await discoverIdFromApi(page)
    test.skip(!id, 'No CIs in system')
    await navigateToDetail(page, id)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(new RegExp(`/cmdb/cmdb/${id}`))
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Select a different CI type in the left tree → correct CI list loads
// QA: Deep-link to a hardware vs non-hardware CI renders the right detail layout
// QA: CI-type permissions (view/manage) gate the visible tree nodes
