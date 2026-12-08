import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, MODULE_TYPE } from './category.fixture'

/**
 * CATEGORY — SMOKE TESTS (Dev Owned)
 *
 * Single type-scoped route — /admin/category?type=<module>. The ?type param is
 * REQUIRED (missing/invalid → 404), so every navigation includes it.
 *
 * Accuracy: URL assertion is STRONG; JS-error assertion fails on any uncaught
 * exception; #app content uses a 500-char minimum to catch blank/error pages.
 */
test.describe('Category — Smoke (Authenticated)', () => {

  test('tree page loads at correct URL with the type param', async ({ page }) => {
    await navigateTo(page)
    await expect(page).toHaveURL(new RegExp(`/admin/category\\?type=${MODULE_TYPE}`))
  })

  test('tree page #app renders real content', async ({ page }) => {
    await navigateTo(page)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('tree page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })
})

// ─── Browser refresh — Industry Standard SPA Resilience ───────────────────────
// A hard reload must keep the user on the type-scoped tree (catches the
// route-guard 404 redirect firing on hydration when the query param is dropped).
test.describe('Category — Browser refresh (Authenticated)', () => {

  test('refreshing keeps the type-scoped tree with content', async ({ page }) => {
    await navigateTo(page)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(new RegExp(`/admin/category\\?type=${MODULE_TYPE}`))
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Add category → node appears in the tree
// QA: Add sub-category → nests under the correct parent
// QA: Reorder (sort drawer) → order persists after reload
// QA: Archive/delete category → confirmation + removed from tree
