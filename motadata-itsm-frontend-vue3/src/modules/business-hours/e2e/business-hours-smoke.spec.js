import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, discoverIdFromList } from './business-hours.fixture'

/**
 * BUSINESS HOURS — SMOKE TESTS (Dev Owned)
 *
 * Accuracy: URL assertion is STRONG — toHaveURL fails on wrong route.
 *           JS error assertion fails on any uncaught exception.
 *           #app content uses a 500-char minimum — catches blank/error pages.
 *
 * URL base: /admin/business-hours  (edit route is /admin/business-hours/<id>)
 */
test.describe('Business Hours — Smoke (Authenticated)', () => {

  // ── List route ──────────────────────────────────────────────────────────────

  test('list page loads at correct URL', async ({ page }) => {
    await navigateTo(page)
    await expect(page).toHaveURL(/\/admin\/business-hours\/?$/)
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
    await expect(page).toHaveURL(/\/admin\/business-hours\/create/)
  })

  test('create page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page, 'create'))
  })

  // ── Edit route (combined edit/detail surface) ────────────────────────────────

  test('edit page loads at correct URL', async ({ page }) => {
    const id = await discoverIdFromList(page)
    test.skip(!id, 'No business-hours records — create at least one to enable this test')
    await navigateTo(page, id)
    await expect(page).toHaveURL(new RegExp(`/admin/business-hours/${id}`))
  })

  test('edit page has no JavaScript errors', async ({ page }) => {
    const id = await discoverIdFromList(page)
    test.skip(!id, 'No business-hours records in system')
    await assertNoJsErrors(page, () => navigateTo(page, id))
  })
})

// ─── Browser refresh — Industry Standard SPA Resilience ───────────────────────
// Pin every route through a hard reload. Catches store-hydration, route-guard,
// and bundle-splitting regressions that pure navigation tests miss.
test.describe('Business Hours — Browser refresh (Authenticated)', () => {

  test('refreshing the list page stays on list with content', async ({ page }) => {
    await navigateTo(page)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/admin\/business-hours\/?$/)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('refreshing the create page stays on create with form', async ({ page }) => {
    await navigateTo(page, 'create')
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/admin\/business-hours\/create/)
    // The submit button proves the form re-hydrated after reload.
    await expect(page.locator('#add-update-btn')).toBeVisible()
  })

  test('refreshing the edit page stays on edit URL when a record exists', async ({ page }) => {
    const id = await discoverIdFromList(page)
    test.skip(!id, 'No business-hours records in system')
    await navigateTo(page, id)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(new RegExp(`/admin/business-hours/${id}`))
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Full create workflow → new business-hours profile appears in the list
// QA: Toggle enable/disable → state persists on reload
// QA: Delete profile → confirmation dialog + removed from list
