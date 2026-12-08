import { test, expect } from '@playwright/test'
import { navigateTo, SEARCH_API, CONFIG_TYPE } from './computer.fixture'

/**
 * SEARCH INTERACTIONS — Dev Owned
 *
 * Pins the FlotoSearchBar + FlotoSearchSelector surface on the list page:
 *   - Search input visible + editable
 *   - Saved-search selector visible
 *   - Typing / clearing leaks no console error
 *   - Reload re-fires the search API (deterministic observation point)
 *
 * Source: src/modules/computer/views/list.vue:30 (selector) and list.vue:133
 *         (FlotoSearchBar).
 */
test.describe('Computer — Search (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
  })

  test('FlotoSearchBar is visible and accepts input', async ({ page }) => {
    const searchInput = page
      .locator('input[placeholder="Select field to search..."]')
      .first()
    await expect(searchInput).toBeVisible()
    await expect(searchInput).toBeEnabled()
    await searchInput.fill('test-query')
    await expect(searchInput).toHaveValue('test-query')
    await searchInput.clear()
    await expect(searchInput).toHaveValue('')
  })

  test('FlotoSearchSelector (saved-search dropdown) is visible', async ({
    page,
  }) => {
    const selector = page.locator('.floto-search-selector').first()
    await expect(selector).toBeVisible()
  })

  test('typing and clearing search leaks no pageerror', async ({ page }) => {
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    const searchInput = page
      .locator('input[placeholder="Select field to search..."]')
      .first()
    await searchInput.fill('xyz')
    await searchInput.clear()
    await page.waitForTimeout(1000)
    const benign = [
      'ResizeObserver',
      'AbortError',
      'Failed to fetch',
      'NetworkError',
    ]
    const unexpected = errors.filter(
      (msg) => !benign.some((known) => msg.includes(known))
    )
    expect(unexpected).toEqual([])
  })

  test('reloading the list re-fires the search API', async ({ page }) => {
    const responsePromise = page
      .waitForResponse(
        (resp) =>
          resp.url().includes(SEARCH_API) &&
          resp.request().method() === 'POST',
        { timeout: 20000 }
      )
      .catch(() => null)
    await page.reload({ waitUntil: 'domcontentloaded' })
    const response = await responsePromise
    expect(
      response,
      `POST ${SEARCH_API} did not fire after reload`
    ).not.toBeNull()
    expect(response.ok()).toBeTruthy()
    await expect(page).toHaveURL(new RegExp(`/computer/${CONFIG_TYPE}/?$`))
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Apply field+value search (e.g. OS name) → list filtered correctly
// QA: Saved-search dropdown — switching pin loads a different filtered set
// QA: Pin a custom search → appears in the saved-search list across sessions
// QA: Health/architecture column filters narrow the result set as expected
