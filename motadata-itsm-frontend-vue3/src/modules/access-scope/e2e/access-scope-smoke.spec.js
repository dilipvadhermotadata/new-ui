import { test, expect } from '@playwright/test'
import {
  navigateToList,
  navigateToCreate,
  navigateToEdit,
  assertNoJsErrors,
  discoverIdFromApi,
} from './access-scope.fixture'

/**
 * SMOKE TESTS — Dev Owned
 *
 * One question per test: does this route EXIST and RESPOND?
 * Accuracy: toHaveURL fails on wrong route; JS-error assertion fails on any
 *           uncaught exception; #app content uses a 500-char floor to rule out
 *           blank / error pages.
 *
 * ⚠️ MCP-UNVALIDATED — selectors derived from source, dev server was down.
 */
test.describe('Custom Scope — Smoke (Authenticated)', () => {
  // ── List route ─────────────────────────────────────────────────────────────

  test('list page loads at correct URL', async ({ page }) => {
    await navigateToList(page)
    await expect(page).toHaveURL(/\/admin\/access-scope/)
  })

  test('list page #app renders real content', async ({ page }) => {
    await navigateToList(page)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('list page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateToList(page))
  })

  // ── Create route ───────────────────────────────────────────────────────────

  test('create page loads at correct URL', async ({ page }) => {
    await navigateToCreate(page)
    await expect(page).toHaveURL(/\/admin\/access-scope\/create/)
  })

  test('create page #app renders real content', async ({ page }) => {
    await navigateToCreate(page)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('create page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateToCreate(page))
  })

  // ── Edit route ─────────────────────────────────────────────────────────────

  test('edit page loads at correct URL when a record exists', async ({ page }) => {
    const id = await discoverIdFromApi(page)
    test.skip(!id, 'No custom scopes in system — create one to enable this test')
    await navigateToEdit(page, id)
    await expect(page).toHaveURL(new RegExp(`/admin/access-scope/edit/${id}`))
  })

  test('edit page has no JavaScript errors when a record exists', async ({ page }) => {
    const id = await discoverIdFromApi(page)
    test.skip(!id, 'No custom scopes in system')
    await assertNoJsErrors(page, () => navigateToEdit(page, id))
  })
})

// ─── Browser refresh — SPA resilience ─────────────────────────────────────────
// Hard-reload every route. Catches store-hydration, route-guard, and
// bundle-splitting regressions that pure navigation tests miss.
test.describe('Custom Scope — Browser refresh (Authenticated)', () => {
  test('refreshing the list page stays on list with content', async ({ page }) => {
    await navigateToList(page)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/admin\/access-scope/)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('refreshing the create page stays on create with the form', async ({ page }) => {
    await navigateToCreate(page)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/admin\/access-scope\/create/)
    await expect(page.locator('#create-btn')).toBeVisible()
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Switch module tab (problem / change / release / asset / cmdb) → correct list loads
// QA: Asset module secondary tab (hardware / software / non-IT / consumable) loads its scopes
// QA: Deep-link edit of a scope from a NON-default module renders the right module context
