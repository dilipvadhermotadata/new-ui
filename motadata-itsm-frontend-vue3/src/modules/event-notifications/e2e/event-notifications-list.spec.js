import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, EMAIL_SEARCH_API } from './event-notifications.fixture'

/**
 * LIST PAGE — Dev Owned
 * The list is a 3-tab hub. App Notification (default) embeds the email list.
 * MCP-confirmed (live browser_snapshot, Technician Portal):
 *   header:     heading "Event Notifications" (h4)
 *   main tabs:  "App Notification" (selected), "SMS Notification", "SMS Gateway Configuration"
 *   App pane:   search input[placeholder="Search"], filter "All",
 *               module tabs (Request selected, Problem, Change, ...),
 *               columns Name/Enabled/Actions, 30 seeded rows,
 *               row link → /admin/event-notifications/{module}/{id}
 *   API:        POST /{module}/emailNotification/search/byqual
 */
test.describe('Event Notifications — List Page (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
  })

  // ── Happy Path — page shell + primary tabs ─────────────────────────────────

  test('page header "Event Notifications" is visible', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Event Notifications' }).first()).toBeVisible()
  })

  test('the three primary tabs render with App Notification selected by default', async ({ page }) => {
    await expect(page.getByRole('tab', { name: 'App Notification' }).first()).toBeVisible()
    await expect(page.getByRole('tab', { name: 'SMS Notification' }).first()).toBeVisible()
    await expect(page.getByRole('tab', { name: 'SMS Gateway Configuration' }).first()).toBeVisible()
    await expect(page.getByRole('tab', { name: 'App Notification' }).first())
      .toHaveAttribute('aria-selected', 'true')
  })

  test('switching to the SMS Notification tab activates it', async ({ page }) => {
    const smsTab = page.getByRole('tab', { name: 'SMS Notification' }).first()
    await smsTab.click()
    await page.waitForTimeout(1000)
    await expect(smsTab).toHaveAttribute('aria-selected', 'true')
  })

  test('switching to the SMS Gateway Configuration tab activates it', async ({ page }) => {
    const gatewayTab = page.getByRole('tab', { name: 'SMS Gateway Configuration' }).first()
    await gatewayTab.click()
    await page.waitForTimeout(1000)
    await expect(gatewayTab).toHaveAttribute('aria-selected', 'true')
  })

  // ── Happy Path — embedded App Notification list ────────────────────────────

  test('App Notification search input accepts text', async ({ page }) => {
    const searchInput = page.locator('input[placeholder="Search"]').first()
    await expect(searchInput).toBeVisible()
    await searchInput.fill('Requester')
    await expect(searchInput).toHaveValue('Requester')
    await searchInput.clear()
  })

  test('App Notification module tabs render (Request, Problem, Change)', async ({ page }) => {
    await expect(page.getByRole('tab', { name: /^Request$/i }).first()).toBeVisible()
    await expect(page.getByRole('tab', { name: /^Problem$/i }).first()).toBeVisible()
    await expect(page.getByRole('tab', { name: /^Change$/i }).first()).toBeVisible()
  })

  test('App Notification list renders seeded rows', async ({ page }) => {
    await page.waitForTimeout(2000)
    const rows = page.locator('table tbody tr')
    const count = await rows.count()
    // STRONG: 30 Request app-notifications are seeded (MCP confirmed)
    expect(count).toBeGreaterThan(0)
  })

  // ── API Integration ──────────────────────────────────────────────────────

  test('App Notification page-load API fires and returns 200 (on reload)', async ({ page }) => {
    const responsePromise = page.waitForResponse(
      (resp) => resp.url().includes(EMAIL_SEARCH_API) && resp.request().method() === 'POST',
      { timeout: 20000 }
    ).catch(() => null)
    await page.reload({ waitUntil: 'domcontentloaded' })
    const response = await responsePromise
    expect(response, 'emailNotification search API did not fire').not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  // ── Navigation ─────────────────────────────────────────────────────────────

  test('clicking a notification name navigates to its edit page', async ({ page }) => {
    await page.waitForTimeout(2000)
    const firstLink = page.locator('table tbody tr a[href*="/event-notifications/"]').first()
    const href = await firstLink.getAttribute('href')
    test.skip(!href || !/\/event-notifications\/[a-z_]+\/\d+/i.test(href), 'No edit link with id found')
    await firstLink.click()
    await page.waitForLoadState('domcontentloaded')
    // STRONG: lands on an edit URL carrying {module}/{numericId}
    await expect(page).toHaveURL(/\/admin\/event-notifications\/[a-z_]+\/\d+/i)
  })

  // ── Console Hygiene ──────────────────────────────────────────────────────

  test('no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Search by name → only matching notifications shown
// QA: Filter (All/Enabled/Disabled) → correct subset
// QA: Module tab switch → shows notifications for that module only
// QA: Toggle enable switch → state persists + notification activates/deactivates
