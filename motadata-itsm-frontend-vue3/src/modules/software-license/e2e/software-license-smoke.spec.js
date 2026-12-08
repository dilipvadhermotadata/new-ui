import { test, expect } from '@playwright/test'
import {
  navigateToList,
  navigateToDetail,
  assertNoJsErrors,
  discoverIdFromApi,
} from './software-license.fixture'

/**
 * SMOKE TESTS — Dev Owned
 *
 * Scope: List + Detail (the only two routes in software-license-routes.js).
 * There is no standalone create route — create is an inline drawer on the list.
 *
 * Accuracy: toHaveURL fails on a wrong route; the JS-error assertion fails on any
 * uncaught exception; the #app content check uses a 500-char floor to rule out
 * blank/error pages.
 *
 * ⚠️ MCP-UNVALIDATED — derived from source, dev server was down.
 */
test.describe('Software License — Smoke (Authenticated)', () => {
  // ── List route ────────────────────────────────────────────────────────────

  test('list page loads at correct URL', async ({ page }) => {
    await navigateToList(page)
    await expect(page).toHaveURL(/\/software-license\/?$/)
  })

  test('list page #app renders real content', async ({ page }) => {
    await navigateToList(page)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('list page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateToList(page))
  })

  // ── Detail route ──────────────────────────────────────────────────────────

  test('detail page loads at correct URL', async ({ page }) => {
    const id = await discoverIdFromApi(page)
    test.skip(!id, 'No software licenses in system — create one to enable this test')
    await navigateToDetail(page, id)
    await expect(page).toHaveURL(new RegExp(`/software-license/${id}`))
  })

  test('detail page has no JavaScript errors', async ({ page }) => {
    const id = await discoverIdFromApi(page)
    test.skip(!id, 'No software licenses in system')
    await assertNoJsErrors(page, () => navigateToDetail(page, id))
  })
})
