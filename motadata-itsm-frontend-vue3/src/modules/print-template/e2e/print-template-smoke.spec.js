import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, discoverIdFromApi } from './print-template.fixture'

/**
 * SMOKE TESTS — Dev Owned
 *
 * Accuracy: URL assertions are STRONG — toHaveURL fails on the 404 redirect the
 *           list guard triggers when `?type=request` is missing. The JS-error
 *           assertion fails on any uncaught exception. App content uses a 500
 *           char minimum (not 0) so blank/error pages cannot pass.
 *
 * Route shape note: this module has no `/:id` detail — the "detail" route is the
 * edit form at `edit/request/:id`.
 */
test.describe('Print Template — Smoke (Authenticated)', () => {

  // ── List route ──────────────────────────────────────────────────────────────

  test('list page loads at correct URL', async ({ page }) => {
    await navigateTo(page)
    await expect(page).toHaveURL(/\/admin\/print-template\?type=request/)
  })

  test('list page #app renders real content', async ({ page }) => {
    await navigateTo(page)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('list page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })

  // ── Create route ────────────────────────────────────────────────────────────

  test('create page loads at correct URL', async ({ page }) => {
    await navigateTo(page, 'create')
    await expect(page).toHaveURL(/\/admin\/print-template\/create/)
  })

  test('create page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page, 'create'))
  })

  // ── Edit (detail) route ─────────────────────────────────────────────────────

  test('edit page loads at correct URL', async ({ page }) => {
    const id = await discoverIdFromApi(page)
    test.skip(!id, 'No records in system — create at least one to enable this test')
    await navigateTo(page, `edit/request/${id}`)
    await expect(page).toHaveURL(new RegExp(`/admin/print-template/edit/request/${id}`))
  })

  test('edit page has no JavaScript errors', async ({ page }) => {
    const id = await discoverIdFromApi(page)
    test.skip(!id, 'No records in system')
    await assertNoJsErrors(page, () => navigateTo(page, `edit/request/${id}`))
  })
})

// ─── Browser refresh — Industry Standard SPA Resilience ───────────────────────
// Pin every route through a hard reload. Catches store-hydration, route-guard,
// and bundle-splitting regressions that pure navigation tests miss. The list
// guard makes refresh especially meaningful here: a broken guard would bounce
// the reloaded page to 404.
test.describe('Print Template — Browser refresh (Authenticated)', () => {

  test('refreshing the list page stays on list with content', async ({ page }) => {
    await navigateTo(page)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/admin\/print-template\?type=request/)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('refreshing the create page stays on create with the submit button', async ({ page }) => {
    await navigateTo(page, 'create')
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/admin\/print-template\/create/)
    await expect(page.locator('#create-btn')).toBeVisible()
  })

  test('refreshing the edit page stays on edit URL when a record exists', async ({ page }) => {
    const id = await discoverIdFromApi(page)
    test.skip(!id, 'No records in system')
    await navigateTo(page, `edit/request/${id}`)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(new RegExp(`/admin/print-template/edit/request/${id}`))
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Each module tab (Change, Purchase, Asset, Asset Movement) loads its own list
// QA: Deep-linking to a tab via ?type=<module> shows the correct template set
