import { test, expect } from '@playwright/test'
import {
  GROUP_TYPES,
  navigateToList,
  listApi,
  createGroupButton,
  firstGroupLink,
} from './user-groups.fixture'
import { UserGroupsListPage } from './UserGroupsListPage'

/**
 * USER GROUPS — LIST VIEW (Dev Owned)
 * Happy Path + API Integration + Navigation.
 *
 * The list is exercised across BOTH group types. The page-load API
 * (POST /<type>/group/search/byqual) must return 200 and the structural chrome
 * (create entry, column headers) must render for every type. Data-dependent
 * assertions branch: technician is seeded (8 rows), requester is empty.
 */
test.describe('User Groups — List: API integration (Authenticated)', () => {
  for (const type of GROUP_TYPES) {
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

test.describe('User Groups — List: structure renders per type (Authenticated)', () => {
  for (const type of GROUP_TYPES) {
    test(`[${type}] create entry and column headers render`, async ({ page }) => {
      await navigateToList(page, type)
      await expect(createGroupButton(page)).toBeVisible()
      const head = page.locator('table thead, table tr').first()
      await expect(head).toContainText(/name/i)
      await expect(head).toContainText(/actions/i)
    })
  }
})

test.describe('User Groups — List: seeded type (technician) (Authenticated)', () => {
  test('technician list shows rows, pagination, search and export controls', async ({ page }) => {
    const list = new UserGroupsListPage(page)
    await navigateToList(page, 'technician')
    await list.waitForList()
    expect(await list.rows.count()).toBeGreaterThan(0)
    await expect(list.paginationSummary).toContainText(/Showing\s+\d+/i)
    await expect(list.searchInput).toBeVisible()
    // Export + Download are present specifically because rows exist.
    await expect(list.exportButton).toBeVisible()
    await expect(list.downloadButton).toBeVisible()
  })

  test('clicking a group row navigates to the edit (:id) route', async ({ page }) => {
    await navigateToList(page, 'technician')
    const link = firstGroupLink(page)
    await expect(link).toBeVisible()
    await link.click()
    await expect(page).toHaveURL(/\/admin\/user-groups\/technician\/\d+$/)
    // STRONG: the edit form must actually render, not just the URL change.
    await expect(page.locator('#create-update-btn')).toBeVisible()
  })

  test('"Create Technician Group" navigates to the create form', async ({ page }) => {
    await navigateToList(page, 'technician')
    await createGroupButton(page).click()
    await expect(page).toHaveURL(/\/admin\/user-groups\/technician\/create$/)
    await expect(page.locator('#name-input')).toBeVisible()
  })
})

test.describe('User Groups — List: empty type (requester) (Authenticated)', () => {
  test('requester list shows the empty state but still offers create', async ({ page }) => {
    const list = new UserGroupsListPage(page)
    await navigateToList(page, 'requester')
    await list.waitForList()
    await expect(list.noData).toBeVisible()
    await expect(createGroupButton(page)).toBeVisible()
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Search by name → list filters to matching groups
// QA: Export / Download → file produced with the expected columns
// QA: Delete a deletable row → confirm dialog → row removed + count decremented
// QA: History drawer → shows the audit trail for the selected group
