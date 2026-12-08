import { test, expect } from '@playwright/test'
import {
  USER_TYPES,
  PRIMARY_TYPE,
  navigateToList,
  listApi,
  addUserButton,
  firstUserLink,
} from './users.fixture'
import { UsersListPage } from './UsersListPage'

/**
 * USERS — LIST VIEW (Dev Owned)
 * Happy Path + API Integration + Navigation + Bulk-action surface.
 *
 * The list is exercised across BOTH user types. The page-load API
 * (POST /<type>/user-management/search/byqual) must return 200 and the
 * structural chrome (add entry, search bar, column headers, toolbar) must render
 * for every type. Both types are seeded, so row-dependent assertions are valid.
 */
test.describe('Users — List: API integration (Authenticated)', () => {
  for (const type of USER_TYPES) {
    test(`[${type}] page-load search API returns 200`, async ({ page }) => {
      const respPromise = page.waitForResponse(
        (r) => r.url().includes(listApi(type)) && r.request().method() === 'POST',
        { timeout: 20000 }
      )
      await navigateToList(page, type)
      const resp = await respPromise
      expect(resp.status()).toBe(200)
    })
  }
})

test.describe('Users — List: structure renders per type (Authenticated)', () => {
  for (const type of USER_TYPES) {
    test(`[${type}] add entry, search bar, toolbar and column headers render`, async ({ page }) => {
      const list = new UsersListPage(page)
      await navigateToList(page, type)
      await list.waitForList()
      await expect(addUserButton(page)).toBeVisible()
      await expect(list.searchBar).toBeVisible()
      await expect(list.refreshButton).toBeVisible()
      const head = page.locator('table thead, table tr').first()
      await expect(head).toContainText(/name/i)
      await expect(head).toContainText(/email/i)
      // Both types are seeded — at least one row must render.
      expect(await list.nameLinks.count()).toBeGreaterThan(0)
      await expect(list.paginationSummary).toContainText(/Showing\s+\d+/i)
    })
  }
})

test.describe('Users — List: navigation (Authenticated)', () => {
  test('clicking a user row navigates to the edit (:id) route', async ({ page }) => {
    await navigateToList(page, PRIMARY_TYPE)
    const link = firstUserLink(page)
    await expect(link).toBeVisible()
    await link.click()
    await expect(page).toHaveURL(/\/admin\/users\/technician\/\d+$/)
    // STRONG: the edit form must actually render, not just the URL change.
    await expect(page.locator('#add-update-btn')).toBeVisible()
  })

  test('"Add Technician" navigates to the create form', async ({ page }) => {
    await navigateToList(page, PRIMARY_TYPE)
    await addUserButton(page).click()
    await expect(page).toHaveURL(/\/admin\/users\/technician\/create$/)
    await expect(page.locator('#add-update-btn')).toBeVisible()
  })
})

// ── Bulk-action surface (Industry Standard for bulk-capable lists) ───────────
test.describe('Users — List: bulk selection (Authenticated)', () => {
  test('selecting a row reveals the bulk-action bar', async ({ page }) => {
    const list = new UsersListPage(page)
    // requester has 2 seeded rows — a stable target for selection.
    await navigateToList(page, 'requester')
    await list.waitForList()
    await list.selectFirstRow()
    await expect(list.bulkSelectedText).toBeVisible()
    await expect(list.takeActionButton).toBeVisible()
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Bulk block/unblock/archive/restore → backend applies to all selected
// QA: Filter dropdown (Verified / Archived / Blocked …) → list re-queries
// QA: Export / Download → file produced with the selected columns
// QA: Column selector → chosen columns persist as a user preference
// QA: Import CSV → batch flow creates the users
