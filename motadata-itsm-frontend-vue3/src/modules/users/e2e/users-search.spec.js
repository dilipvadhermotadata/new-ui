import { test, expect } from '@playwright/test'
import { navigateToList, searchBar, assertNoJsErrors } from './users.fixture'

/**
 * USERS — SEARCH (FlotoSearchBar) (Dev Owned)
 *
 * The list hosts a FlotoSearchBar with `allow-keywords=false`, so search is
 * field-driven: clicking the bar opens a field-selection menu (Name, Email,
 * Logon Name, …). Captured live — placeholder "Select field to search...".
 *
 * Dev scope: the search affordance EXISTS and RESPONDS. Actual result filtering
 * (does the list shrink to matches?) is a QA correctness concern.
 */
test.describe('Users — Search (Authenticated)', () => {
  test('FlotoSearchBar renders with the expected placeholder', async ({ page }) => {
    await navigateToList(page, 'technician')
    const bar = searchBar(page)
    await expect(bar).toBeVisible()
    await expect(bar).toHaveAttribute('placeholder', /select field to search/i)
  })

  test('clicking the search bar opens the field-selection menu', async ({ page }) => {
    await navigateToList(page, 'technician')
    await searchBar(page).click()
    // The field picker lists searchable user fields.
    await expect(page.getByRole('menuitem', { name: /^Name$/ }).first()).toBeVisible()
    await expect(page.getByRole('menuitem', { name: /^Email$/ }).first()).toBeVisible()
    await expect(page.getByRole('menuitem', { name: /^Logon Name$/ }).first()).toBeVisible()
  })

  test('selecting a search field keeps the user on the list and advances the builder', async ({
    page,
  }) => {
    await navigateToList(page, 'technician')
    await searchBar(page).click()
    await page.getByRole('menuitem', { name: /^Email$/ }).first().click()
    await page.waitForTimeout(500)
    // Still on the type-scoped list (the search builder is inline, not a route change).
    await expect(page).toHaveURL(/\/admin\/users\/technician$/)
    // After picking a field the input's placeholder changes, so assert the
    // search-bar CONTAINER persists rather than the (now-stale) placeholder.
    await expect(page.locator('#search-box')).toBeVisible()
  })

  test('opening the search field menu produces no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, async () => {
      await navigateToList(page, 'technician')
      await searchBar(page).click()
      await page.waitForTimeout(500)
    })
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Search by Email = "john@…" → list shows only matching users
// QA: Save search → persists and reloads with the saved criteria
// QA: Multi-criteria AND/OR combinations return the correct result set
// QA: Pinned/persisted search restores on revisit
