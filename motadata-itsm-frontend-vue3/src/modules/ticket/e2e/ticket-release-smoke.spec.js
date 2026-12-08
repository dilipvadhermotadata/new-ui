import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, discoverIdFromApi } from './ticket.fixture'

/**
 * SMOKE TESTS — Dev Owned (ticket type: release)
 *
 * STRONG URL assertions, 500-char #app floor, JS-error capture.
 */
const TYPE = 'release'

test.describe('Ticket Release — Smoke (Authenticated)', () => {

  test('list page loads at correct URL', async ({ page }) => {
    await navigateTo(page, undefined, TYPE)
    await expect(page).toHaveURL(/\/t\/release\/?$/)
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
    await expect(page).toHaveURL(/\/t\/release\/create/)
  })

  test('create page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page, 'create', TYPE))
  })

  test('detail page loads at correct URL', async ({ page }) => {
    const id = await discoverIdFromApi(page, TYPE)
    test.skip(!id, 'No release records in system')
    await navigateTo(page, id, TYPE)
    await expect(page).toHaveURL(new RegExp(`/t/release/${id}`))
  })

  test('detail page has no JavaScript errors', async ({ page }) => {
    const id = await discoverIdFromApi(page, TYPE)
    test.skip(!id, 'No release records in system')
    await assertNoJsErrors(page, () => navigateTo(page, id, TYPE))
  })
})

// ─── Browser refresh — SPA Resilience ─────────────────────────────────────────
test.describe('Ticket Release — Browser refresh (Authenticated)', () => {

  test('refreshing the list page stays on list with content', async ({ page }) => {
    await navigateTo(page, undefined, TYPE)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/t\/release\/?$/)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('refreshing the create page stays on create with action buttons', async ({ page }) => {
    await navigateTo(page, 'create', TYPE)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/t\/release\/create/)
    await expect(page.locator('#create-btn')).toBeVisible()
  })

  test('refreshing the detail page stays on detail URL when a record exists', async ({ page }) => {
    const id = await discoverIdFromApi(page, TYPE)
    test.skip(!id, 'No release records in system')
    await navigateTo(page, id, TYPE)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(new RegExp(`/t/release/${id}`))
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Release lifecycle through stages (Submitted → Planning → Build → Deploy → …)
