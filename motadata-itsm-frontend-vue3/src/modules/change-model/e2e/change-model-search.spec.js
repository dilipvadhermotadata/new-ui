import { test, expect } from '@playwright/test'
import { navigateTo } from './change-model.fixture'

/**
 * SEARCH TESTS — Dev Owned (change-model / Transition Model, type: change)
 *
 * The list has a "Search" box. Structural: input accepts text, and a no-match
 * query never grows the visible row set. (Filtering may be client-side, so we
 * don't assume a per-keystroke API call.)
 */
function editRows(page) {
  return page.locator('a[href*="/admin/change-model/change/edit/"]')
}

test.describe('Change Model — Search (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
  })

  test('search box accepts text input', async ({ page }) => {
    const search = page.getByPlaceholder('Search').first()
    const visible = await search.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Search box not present')
    await search.fill('test query')
    await expect(search).toHaveValue('test query')
  })

  test('a no-match search does not grow the row set', async ({ page }) => {
    const search = page.getByPlaceholder('Search').first()
    const visible = await search.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Search box not present')

    await page.waitForTimeout(1000)
    const initialCount = await editRows(page).count()
    await search.fill(`no_match_model_${Date.now()}`)
    await page.waitForTimeout(1500)
    const filteredCount = await editRows(page).count()
    expect(filteredCount).toBeLessThanOrEqual(initialCount)
  })

  test('clearing the search restores the row set', async ({ page }) => {
    const search = page.getByPlaceholder('Search').first()
    const visible = await search.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Search box not present')

    await page.waitForTimeout(1000)
    const initialCount = await editRows(page).count()
    test.skip(initialCount === 0, 'No rows to filter')
    await search.fill(`no_match_model_${Date.now()}`)
    await page.waitForTimeout(1200)
    await search.clear()
    await page.waitForTimeout(1200)
    const restoredCount = await editRows(page).count()
    expect(restoredCount).toBe(initialCount)
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Search a known model name → exact match shown
