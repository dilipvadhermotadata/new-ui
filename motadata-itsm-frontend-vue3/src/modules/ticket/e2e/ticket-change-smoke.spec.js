import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, discoverIdFromApi } from './ticket.fixture'

/**
 * SMOKE TESTS — Dev Owned (ticket type: change)
 *
 * Same accuracy contract as the request smoke suite: STRONG URL assertions,
 * 500-char #app floor, JS-error capture (minus KNOWN_ERRORS).
 */
const TYPE = 'change'

test.describe('Ticket Change — Smoke (Authenticated)', () => {

  test('list page loads at correct URL', async ({ page }) => {
    await navigateTo(page, undefined, TYPE)
    await expect(page).toHaveURL(/\/t\/change\/?$/)
  })

  test('list page #app renders real content', async ({ page }) => {
    await navigateTo(page, undefined, TYPE)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('list page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page, undefined, TYPE))
  })

  test('create page loads at correct URL', async ({ page }) => {
    await navigateTo(page, 'create', TYPE)
    await expect(page).toHaveURL(/\/t\/change\/create/)
  })

  test('create page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page, 'create', TYPE))
  })

  test('detail page loads at correct URL', async ({ page }) => {
    const id = await discoverIdFromApi(page, TYPE)
    test.skip(!id, 'No change records in system')
    await navigateTo(page, id, TYPE)
    await expect(page).toHaveURL(new RegExp(`/t/change/${id}`))
  })

  test('detail page has no JavaScript errors', async ({ page }) => {
    const id = await discoverIdFromApi(page, TYPE)
    test.skip(!id, 'No change records in system')
    await assertNoJsErrors(page, () => navigateTo(page, id, TYPE))
  })
})

// ─── Browser refresh — SPA Resilience ─────────────────────────────────────────
test.describe('Ticket Change — Browser refresh (Authenticated)', () => {

  test('refreshing the list page stays on list with content', async ({ page }) => {
    await navigateTo(page, undefined, TYPE)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/t\/change\/?$/)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('refreshing the create page stays on create with action buttons', async ({ page }) => {
    await navigateTo(page, 'create', TYPE)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/t\/change\/create/)
    await expect(page.locator('#create-btn')).toBeVisible()
  })

  test('refreshing the detail page stays on detail URL when a record exists', async ({ page }) => {
    const id = await discoverIdFromApi(page, TYPE)
    test.skip(!id, 'No change records in system')
    await navigateTo(page, id, TYPE)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(new RegExp(`/t/change/${id}`))
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Change lifecycle through stages (Submitted → Planning → Approval → …)
