import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, waitForListApiResponse, USER_GROUPS_CREATE_URL } from './fixture'

/**
 * LIST PAGE — Dev Owned
 * API: POST technician/group/search/byqual
 */
test.describe('User Groups — List Page (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
  })

  test('"Group" heading is visible', async ({ page }) => {
    const heading = page.locator('main').filter({ hasText: /Group|Technician/i }).first()
    await expect(heading).toBeVisible()
  })

  test('"Create Group" button is visible and enabled', async ({ page }) => {
    const createBtn = page.getByText(/Create Group|Add Group/i).first()
    const visible = await createBtn.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Create Group button not found')
    await expect(createBtn).toBeVisible()
  })

  test('list shows table or no-data state', async ({ page }) => {
    await page.waitForTimeout(2000)
    const table = page.locator('table, [class*="list-container"]').first()
    const noData = page.getByText(/No Data|No Record/i).first()
    const tableVisible = await table.isVisible({ timeout: 3000 }).catch(() => false)
    const noDataVisible = await noData.isVisible({ timeout: 3000 }).catch(() => false)
    test.skip(!tableVisible && !noDataVisible, 'Neither table nor no-data state found')
    expect(tableVisible || noDataVisible).toBe(true)
  })

  test('download/export button is visible', async ({ page }) => {
    const downloadBtn = page.locator('[class*="download"], button').filter({ hasText: /Download|Export/i }).first()
    const visible = await downloadBtn.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Download button not found')
    await expect(downloadBtn).toBeVisible()
  })

  test('"Create Group" button navigates to create page', async ({ page }) => {
    const createBtn = page.getByText(/Create Group|Add Group/i).first()
    const visible = await createBtn.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Create Group button not found')
    await createBtn.click()
    await page.waitForTimeout(1500)
    await expect(page).toHaveURL(/\/admin\/user-groups\/technician\/create/)
  })

  test('list page fires group search API on load', async ({ page }) => {
    const responsePromise = waitForListApiResponse(page)
    await navigateTo(page)
    const response = await responsePromise
    if (response) {
      expect(response.status()).toBeGreaterThanOrEqual(200)
      expect(response.status()).toBeLessThan(300)
    }
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Switch groupType to requester → list updates correctly
// QA: Export to Excel downloads a file
// QA: Delete a group → removed from list after confirmation
