import { test, expect } from '@playwright/test'
import { navigateTo, LIST_API, SEARCH_PLACEHOLDER } from './print-template.fixture'

/**
 * SEARCH TESTS — Dev Owned
 *
 * The list mounts a FlotoSearchBar (placeholder "Select field to search...").
 * Dev verifies the search surface is present, accepts input, and triggers the
 * search API. Correctness of the filtered result set is QA territory.
 */
const SEARCH = `input[placeholder="${SEARCH_PLACEHOLDER}"]`

test.describe('Print Template — Search (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
  })

  test('search bar is present and accepts input', async ({ page }) => {
    const search = page.locator(SEARCH).first()
    await expect(search).toBeVisible()
    await expect(search).toBeEnabled()
    await search.fill('standard')
    await expect(search).toHaveValue('standard')
    await search.clear()
  })

  test('search triggers the list API', async ({ page }) => {
    const search = page.locator(SEARCH).first()
    const visible = await search.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Search bar not present')

    const responsePromise = page.waitForResponse(
      (resp) => resp.url().includes(LIST_API) && resp.request().method() === 'POST',
      { timeout: 15000 }
    ).catch(() => null)

    await search.fill('standard')
    await search.press('Enter')
    const response = await responsePromise
    expect(response).not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  test('no-match search does not exceed the initial row count', async ({ page }) => {
    await page.waitForTimeout(2000)
    const initialCount = await page.locator('table tbody tr').count()

    const search = page.locator(SEARCH).first()
    const visible = await search.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Search bar not present')

    const responsePromise = page.waitForResponse(
      (resp) => resp.url().includes(LIST_API) && resp.request().method() === 'POST',
      { timeout: 15000 }
    ).catch(() => null)

    await search.fill('zzz_no_match_xyz')
    await search.press('Enter')
    await responsePromise
    await page.waitForTimeout(1000)

    const filteredCount = await page.locator('table tbody tr').count()
    expect(filteredCount).toBeLessThanOrEqual(initialCount)
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Search a known template name → only matching rows remain
// QA: Field-select filter changes which attribute the keyword matches against
// QA: Clearing the search restores the full result set
