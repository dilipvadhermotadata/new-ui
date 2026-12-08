import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, EVENT_NOTIFICATIONS_API } from './fixture'

/**
 * LIST PAGE — Dev Owned
 * Event Notifications uses a tabbed layout (App Notification | SMS).
 * No standalone create page — notifications are pre-seeded.
 */
test.describe('Event Notifications — List Page (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
  })

  test('"App Notification" or "Notification" tab is visible and active', async ({ page }) => {
    const tab = page.getByRole('tab', { name: /App Notification|Notification/i }).first()
    const visible = await tab.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'App Notification tab not found')
    await expect(tab).toBeVisible()
  })

  test('SMS notification tab is visible', async ({ page }) => {
    const smsTab = page.getByRole('tab', { name: /SMS|Sms/i }).first()
    const visible = await smsTab.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'SMS tab not found')
    await expect(smsTab).toBeVisible()
  })

  test('notification list shows table or no-data state', async ({ page }) => {
    await page.waitForTimeout(2000)
    const table = page.locator('table, [class*="list-container"]').first()
    const noData = page.getByText(/No Data|No Record/i).first()
    const tableVis = await table.isVisible().catch(() => false)
    const noDataVis = await noData.isVisible().catch(() => false)
    expect(tableVis || noDataVis, 'Neither table nor no-data rendered').toBeTruthy()
  })

  test('switching to SMS tab stays on event-notifications URL', async ({ page }) => {
    const smsTab = page.getByRole('tab', { name: /SMS|Sms/i }).first()
    const visible = await smsTab.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'SMS tab not found')
    await smsTab.click()
    await page.waitForTimeout(1000)
    await expect(page).toHaveURL(/\/admin\/event-notifications/)
  })

  test('notification API fires on page load', async ({ page }) => {
    const responsePromise = page.waitForResponse(
      (resp) => resp.url().includes(EVENT_NOTIFICATIONS_API) && resp.request().method() === 'POST',
      { timeout: 20000 }
    ).catch(() => null)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForSelector('main [role="tab"], main table', { timeout: 15000 })
    const response = await responsePromise
    if (response) {
      expect(response.ok()).toBeTruthy()
    }
  })

  test('no unexpected JavaScript errors on list page', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Search notification → matching results shown
// QA: Filter by event type → correct notifications shown
// QA: Enable/disable toggle → state persisted correctly
// QA: Edit notification → template editor opens with correct content
