import { test, expect } from '@playwright/test'
import { navigateTo } from './service-catalog.fixture'

/**
 * SEARCH TESTS — Dev Owned (service-catalog)
 *
 * The services panel has a "Search" box. Structural: input accepts text, and a
 * no-match query never grows the visible card set. (Filtering may be client-side
 * or server-side; we don't assume a per-keystroke API call.)
 */
function serviceCards(page) {
  return page.locator('a[href*="/service-catalog/"]').filter({ has: page.locator('h6') })
}
function servicesSearch(page) {
  // The list has two Search boxes (categories + services); the services one is last.
  return page.getByPlaceholder('Search').last()
}

test.describe('Service Catalog — Search (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
  })

  test('services search box accepts text input', async ({ page }) => {
    const search = servicesSearch(page)
    await expect(search).toBeVisible({ timeout: 10000 })
    await search.fill('test query')
    await expect(search).toHaveValue('test query')
  })

  test('a no-match search does not grow the card set', async ({ page }) => {
    const search = servicesSearch(page)
    await expect(search).toBeVisible({ timeout: 10000 })

    await page.waitForTimeout(1500)
    const initialCount = await serviceCards(page).count()
    await search.fill(`no_match_service_${Date.now()}`)
    await page.waitForTimeout(1800)
    const filteredCount = await serviceCards(page).count()
    expect(filteredCount).toBeLessThanOrEqual(initialCount)
  })

  test('clearing the search restores the card set', async ({ page }) => {
    const search = servicesSearch(page)
    await expect(search).toBeVisible({ timeout: 10000 })

    await page.waitForTimeout(1500)
    const initialCount = await serviceCards(page).count()
    test.skip(initialCount === 0, 'No cards to filter')
    await search.fill(`no_match_service_${Date.now()}`)
    await page.waitForTimeout(1500)
    await search.clear()
    await page.waitForTimeout(1800)
    const restoredCount = await serviceCards(page).count()
    expect(restoredCount).toBeGreaterThanOrEqual(initialCount)
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Search a known service name → exact match shown
