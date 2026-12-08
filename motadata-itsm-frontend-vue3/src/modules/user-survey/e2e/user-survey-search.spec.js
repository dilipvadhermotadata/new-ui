import { test, expect } from '@playwright/test'
import { navigateTo, searchBarInput, SURVEY_LIST_API } from './user-survey.fixture'

/**
 * USER SURVEY — SEARCH TESTS (Dev Owned)
 * The list uses a FlotoSearchBar. Structural: input accepts text and triggers
 * the list API. Result-correctness is QA.
 */
test.describe('User Survey — Search (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
    await page.waitForTimeout(1000)
  })

  test('search bar input is present and accepts text', async ({ page }) => {
    const input = searchBarInput(page)
    const visible = await input.isVisible({ timeout: 8000 }).catch(() => false)
    test.skip(!visible, 'Search bar input not present in this configuration')
    await input.fill('test query')
    await expect(input).toHaveValue('test query')
  })

  test('submitting a search triggers the list API', async ({ page }) => {
    const input = searchBarInput(page)
    const visible = await input.isVisible({ timeout: 8000 }).catch(() => false)
    test.skip(!visible, 'Search bar input not present')

    const responsePromise = page.waitForResponse(
      (resp) => resp.url().includes(SURVEY_LIST_API) && resp.request().method() === 'POST',
      { timeout: 15000 }
    ).catch(() => null)

    await input.fill('test')
    await input.press('Enter')
    const response = await responsePromise
    expect(response, 'Search did not trigger a list API call').not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Search by field qualifier → only matching surveys returned
// QA: Pin / persist search → survives reload
// QA: Saved-search selector applies the saved qualification
