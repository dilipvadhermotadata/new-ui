import { test, expect } from '@playwright/test'
import {
  navigateTo,
  assertNoJsErrors,
  discoverIdFromApi,
  SUBMIT_BTN_ID,
  CANCEL_BTN_ID,
} from './knowledge.fixture'

/**
 * SMOKE TESTS — Dev Owned
 *
 * MCP-UNVALIDATED: dev server was down during scaffold. Selectors/content are
 * code-derived; confirm against a live browser before treating failures as real.
 *
 * Accuracy: URL assertion is STRONG — toHaveURL fails on wrong route.
 *           JS error assertion fails on any uncaught exception (minus KNOWN_ERRORS).
 *           App content uses a 500-char minimum (not 0) — catches blank/error pages.
 */
test.describe('Knowledge — Smoke (Authenticated)', () => {

  // ── List route ──────────────────────────────────────────────────────────────

  test('list page loads at correct URL', async ({ page }) => {
    await navigateTo(page)
    await expect(page).toHaveURL(/\/knowledge\/?$/)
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
    await expect(page).toHaveURL(/\/knowledge\/create/)
  })

  test('create page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page, 'create'))
  })

  // ── Detail (read) route ─────────────────────────────────────────────────────

  test('detail page loads at correct URL', async ({ page }) => {
    const id = await discoverIdFromApi(page)
    test.skip(!id, 'No knowledge articles in system — create at least one to enable this test')
    await navigateTo(page, `${id}/read`)
    await expect(page).toHaveURL(new RegExp(`/knowledge/${id}/read`))
  })

  test('detail page has no JavaScript errors', async ({ page }) => {
    const id = await discoverIdFromApi(page)
    test.skip(!id, 'No knowledge articles in system')
    await assertNoJsErrors(page, () => navigateTo(page, `${id}/read`))
  })
})

// ─── Browser refresh — Industry Standard SPA Resilience ───────────────────────
// Pin every route through a hard reload. Catches store-hydration, route-guard,
// and bundle-splitting regressions that pure navigation tests miss.
test.describe('Knowledge — Browser refresh (Authenticated)', () => {

  test('refreshing the list page stays on list with content', async ({ page }) => {
    await navigateTo(page)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/knowledge\/?$/)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('refreshing the create page stays on create with form controls', async ({ page }) => {
    await navigateTo(page, 'create')
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/knowledge\/create/)
    // Knowledge create has no #create-btn — submit is #save-as-draft-update-draft-btn,
    // cancel is #cancel-btn. Either confirms the form mounted after reload.
    const submit = page.locator(SUBMIT_BTN_ID)
    const cancel = page.locator(CANCEL_BTN_ID)
    const submitVisible = await submit.isVisible({ timeout: 8000 }).catch(() => false)
    const cancelVisible = await cancel.isVisible({ timeout: 8000 }).catch(() => false)
    expect(submitVisible || cancelVisible).toBeTruthy()
  })

  test('refreshing the detail page stays on detail URL when a record exists', async ({ page }) => {
    const id = await discoverIdFromApi(page)
    test.skip(!id, 'No knowledge articles in system')
    await navigateTo(page, `${id}/read`)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(new RegExp(`/knowledge/${id}/read`))
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Create → publish → article appears in folder list
// QA: Like/dislike feedback updates positive/negative counts
// QA: Move article between folders / restore from trash
// QA: CXO user is redirected to 404 on module entry (main.vue guard)
