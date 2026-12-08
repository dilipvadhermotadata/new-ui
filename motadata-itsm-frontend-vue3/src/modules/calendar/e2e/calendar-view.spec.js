import { test, expect } from '@playwright/test'
import {
  navigateTo,
  waitForTabs,
  switchToTab,
  tabNav,
  assertNoJsErrors,
  CALENDAR_API,
  TAB_CALENDAR,
  TAB_LEAVE,
} from './calendar.fixture'

/**
 * CALENDAR — VISUALIZATION TESTS (Dev Owned)
 *
 * The page is a tabbed visualization (no CRUD routes). Dev verifies the tab
 * shell renders, the default Calendar tab shows the FullCalendar grid, the tab
 * switch swaps the active pane, and the page-load events API responds. Event
 * correctness / date math / filter results are QA.
 */
test.describe('Calendar — Visualization (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
    await waitForTabs(page)
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('tab bar renders with both calendar tabs', async ({ page }) => {
    await expect(tabNav(page)).toBeVisible()
    await expect(page.locator('.ant-tabs-tab', { hasText: TAB_CALENDAR }).first()).toBeVisible()
    await expect(page.locator('.ant-tabs-tab', { hasText: TAB_LEAVE }).first()).toBeVisible()
  })

  test('Calendar tab is active by default and renders the FullCalendar grid', async ({ page }) => {
    // STRONG: the FullCalendar wrapper appears once the default module loads.
    const grid = page.locator('.full-calendar-wrapper, .fc').first()
    await expect(grid).toBeVisible({ timeout: 15000 })
  })

  // ── Tab Navigation ──────────────────────────────────────────────────────────

  test('switching to "Technician Leave Calendar" activates that tab', async ({ page }) => {
    await switchToTab(page, TAB_LEAVE)
    // STRONG: the leave tab becomes the active tab...
    const activeTab = page.locator('.ant-tabs-tab-active')
    await expect(activeTab).toContainText(TAB_LEAVE)
    // ...and an active tab pane with real content is shown. (This MTab keeps
    // inactive panes mounted, so we assert the active pane — not the absence of
    // the calendar grid — which proves the pane actually swapped.)
    const activePane = page.locator('.ant-tabs-tabpane-active').first()
    await expect(activePane).toBeVisible()
    const html = await activePane.innerHTML()
    expect(html.length, 'Leave-calendar pane rendered empty').toBeGreaterThan(50)
  })

  test('switching back to "Calendar" re-renders the grid', async ({ page }) => {
    await switchToTab(page, TAB_LEAVE)
    await switchToTab(page, TAB_CALENDAR)
    const activeTab = page.locator('.ant-tabs-tab-active')
    await expect(activeTab).toContainText(TAB_CALENDAR)
    await expect(page.locator('.full-calendar-wrapper, .fc').first()).toBeVisible({ timeout: 15000 })
  })

  // ── API Integration ───────────────────────────────────────────────────────

  test('page-load calendar events API fires and returns 200', async ({ page }) => {
    const responsePromise = page.waitForResponse(
      (resp) => resp.url().includes(CALENDAR_API) && resp.request().method() === 'POST',
      { timeout: 20000 }
    ).catch(() => null)

    await navigateTo(page)
    const response = await responsePromise
    // The events search fires once the default module is selected in the filter.
    expect(response, 'Calendar events search API did not fire').not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  test('page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Events render on the correct dates for each module (request/problem/...)
// QA: Filter by module/technician/group → event set updates correctly
// QA: Click an event → opens correct detail/tooltip with right data
// QA: Mark leave drawer → create leave → appears on the leave calendar
// QA: Date-range navigation (next/prev/today) reloads correct events
