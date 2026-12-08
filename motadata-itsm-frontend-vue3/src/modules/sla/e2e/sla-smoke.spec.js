import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, discoverEditPathFromList } from './sla.fixture'

/**
 * SLA — SMOKE TESTS (Dev Owned)
 *
 * Accuracy: URL assertion is STRONG — toHaveURL fails on wrong route.
 *           JS error assertion fails on any uncaught exception.
 *           #app content uses a 500-char minimum — catches blank/error pages.
 *
 * URL base: /admin/sla  (edit route is /admin/sla/<moduleName>/<id>)
 */
test.describe('SLA — Smoke (Authenticated)', () => {

  // ── List route ──────────────────────────────────────────────────────────────

  test('list page loads at correct URL', async ({ page }) => {
    await navigateTo(page)
    await expect(page).toHaveURL(/\/admin\/sla\/?$/)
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
    await expect(page).toHaveURL(/\/admin\/sla\/create/)
  })

  test('create page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page, 'create'))
  })

  // ── Edit route (combined edit/detail surface) ────────────────────────────────

  test('edit page loads at correct URL', async ({ page }) => {
    const editPath = await discoverEditPathFromList(page)
    test.skip(!editPath, 'No SLA records in system — create at least one to enable this test')
    await navigateTo(page, editPath)
    await expect(page).toHaveURL(new RegExp(`/admin/sla/${editPath}`))
  })

  test('edit page has no JavaScript errors', async ({ page }) => {
    const editPath = await discoverEditPathFromList(page)
    test.skip(!editPath, 'No SLA records in system')
    await assertNoJsErrors(page, () => navigateTo(page, editPath))
  })
})

// ─── Browser refresh — Industry Standard SPA Resilience ───────────────────────
// Pin every route through a hard reload. Catches store-hydration, route-guard,
// and bundle-splitting regressions that pure navigation tests miss.
test.describe('SLA — Browser refresh (Authenticated)', () => {

  test('refreshing the list page stays on list with content', async ({ page }) => {
    await navigateTo(page)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/admin\/sla\/?$/)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('refreshing the create page stays on create with form', async ({ page }) => {
    await navigateTo(page, 'create')
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/admin\/sla\/create/)
    // The create form's submit button proves the form re-hydrated after reload.
    await expect(page.locator('#create-update-sla-btn')).toBeVisible()
  })

  test('refreshing the edit page stays on edit URL when a record exists', async ({ page }) => {
    const editPath = await discoverEditPathFromList(page)
    test.skip(!editPath, 'No SLA records in system')
    await navigateTo(page, editPath)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(new RegExp(`/admin/sla/${editPath}`))
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Full create workflow → new SLA appears in the list
// QA: Toggle enable switch → state persists on reload
// QA: Delete SLA → confirmation dialog + removed from list
