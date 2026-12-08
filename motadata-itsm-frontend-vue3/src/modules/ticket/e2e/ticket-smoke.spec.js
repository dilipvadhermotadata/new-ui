import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, discoverIdFromApi } from './ticket.fixture'

/**
 * SMOKE TESTS — Dev Owned (ticket type: request)
 *
 * Accuracy:
 *   - URL assertions are STRONG (toHaveURL fails on a wrong route).
 *   - #app content uses a 500-char floor — catches blank / error pages.
 *   - JS-error assertion fails on any uncaught exception (minus KNOWN_ERRORS).
 */
test.describe('Ticket Request — Smoke (Authenticated)', () => {

  // ── List route ──────────────────────────────────────────────────────────
  test('list page loads at correct URL', async ({ page }) => {
    await navigateTo(page)
    await expect(page).toHaveURL(/\/t\/request\/?$/)
  })

  test('list page #app renders real content', async ({ page }) => {
    await navigateTo(page)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('list page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })

  // ── Create route ──────────────────────────────────────────────────────────
  test('create page loads at correct URL', async ({ page }) => {
    await navigateTo(page, 'create')
    await expect(page).toHaveURL(/\/t\/request\/create/)
  })

  test('create page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page, 'create'))
  })

  // ── Detail route ──────────────────────────────────────────────────────────
  test('detail page loads at correct URL', async ({ page }) => {
    const id = await discoverIdFromApi(page)
    test.skip(!id, 'No request records in system — create at least one to enable this test')
    await navigateTo(page, id)
    await expect(page).toHaveURL(new RegExp(`/t/request/${id}`))
  })

  test('detail page has no JavaScript errors', async ({ page }) => {
    const id = await discoverIdFromApi(page)
    test.skip(!id, 'No request records in system')
    await assertNoJsErrors(page, () => navigateTo(page, id))
  })
})

// ─── Browser refresh — Industry-Standard SPA Resilience ───────────────────────
// Hard-reload every route. Catches store-hydration, route-guard, and
// bundle-splitting regressions that pure navigation tests miss.
test.describe('Ticket Request — Browser refresh (Authenticated)', () => {

  test('refreshing the list page stays on list with content', async ({ page }) => {
    await navigateTo(page)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/t\/request\/?$/)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('refreshing the create page stays on create with action buttons', async ({ page }) => {
    await navigateTo(page, 'create')
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/t\/request\/create/)
    await expect(page.locator('#create-btn')).toBeVisible()
  })

  test('refreshing the detail page stays on detail URL when a record exists', async ({ page }) => {
    const id = await discoverIdFromApi(page)
    test.skip(!id, 'No request records in system')
    await navigateTo(page, id)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(new RegExp(`/t/request/${id}`))
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Create → process → close full lifecycle
// QA: Data correctness — created ticket appears in list with correct fields
