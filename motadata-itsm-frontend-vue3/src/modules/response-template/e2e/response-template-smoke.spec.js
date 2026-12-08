import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors } from './response-template.fixture'

/**
 * RESPONSE TEMPLATE — SMOKE TESTS (Dev Owned)
 *
 * The working surface is the list route (create/edit are inline drawers; the
 * declared /create and /:id route views are dead code — not covered).
 *
 * Accuracy: URL assertion is STRONG; JS-error assertion fails on any uncaught
 * exception; #app content uses a 500-char minimum to catch blank/error pages.
 */
test.describe('Response Template — Smoke (Authenticated)', () => {

  test('list page loads at correct URL', async ({ page }) => {
    await navigateTo(page)
    await expect(page).toHaveURL(/\/admin\/response-template\/?$/)
  })

  test('list page #app renders real content', async ({ page }) => {
    await navigateTo(page)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('list page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })
})

// ─── Browser refresh — Industry Standard SPA Resilience ───────────────────────
test.describe('Response Template — Browser refresh (Authenticated)', () => {

  test('refreshing the list page stays on list with content', async ({ page }) => {
    await navigateTo(page)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/admin\/response-template\/?$/)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Create response template → appears in the list
// QA: Edit template inline → changes persist on reload
// QA: Delete template → confirmation dialog + removed from list
// QA: Toggle enabled → state persists
