import { test as base, expect } from '@playwright/test'

/**
 * Co-located E2E fixtures for the Calendar module (Dev-owned).
 *
 * Single top-level route (config.directRoutesAvailable === true):
 *   /calendar   → views/view.vue  (tabbed visualization)
 *
 * The view is an MTab with two panes:
 *   - "Calendar"                  → FullCalendar grid (.full-calendar-wrapper .fc)
 *   - "Technician Leave Calendar" → availability chart view
 * Create/edit of user-leave happens in an inline FlotoDrawerForm
 * (mark-leave-drawer), opened contextually by clicking a leave date — that is
 * QA territory, not covered here.
 *
 * Page-load API: POST <module>/calender/search  (note the source spelling
 * "calender"); fires once a default module is selected in the filter.
 *
 * MCP-UNVALIDATED: dev server was DOWN during scaffold (curl → 000). Selectors
 * are code-derived (.full-calendar-wrapper, ant tabs) and validated by the run.
 */
export const test = base.extend({
  calendarPage: async ({ page }, use) => {
    await navigateTo(page)
    await use(page)
  },
})

export { expect }

/** The only Calendar route (top-level). */
export const BASE_URL = '/calendar'

/** Page-load calendar events API fragment (POST <module>/calender/search). */
export const CALENDAR_API = '/calender/search'

/** Exact tab labels (resolved i18n: t('calendar'), t('technician_leave_calendar')). */
export const TAB_CALENDAR = /^Calendar$/i
export const TAB_LEAVE = /Technician Leave Calendar/i

export const KNOWN_ERRORS = [
  'Permission Denied', 'AxiosError', 'Request failed', 'Network Error',
  'Failed to load resource', 'ChatSocketProvider', 'xhr poll error',
  '<svg> attribute', '502', '401', '403', 'ant-design-vue', 'is deprecated',
  'InvalidStateError', 'SockJS', 'Clear-Site-Data', 'Content-Security-Policy',
  'Unhandled error', 'is not a function', 'Failed to fetch',
]

/**
 * Navigate to /calendar and wait for real content.
 * @param {import('@playwright/test').Page} page
 */
export async function navigateTo(page) {
  await page.goto(BASE_URL)
  await page.waitForLoadState('domcontentloaded')
  await page.waitForFunction(
    () => {
      const app = document.querySelector('#app')
      return app && app.children.length > 0 && app.innerHTML.length > 100
    },
    { timeout: 15000 }
  )
  await page.waitForTimeout(2000)
}

/** The MTab nav bar (ant tabs). */
export function tabNav(page) {
  return page.locator('.ant-tabs-nav').first()
}

/** Wait for the tab bar to render. */
export async function waitForTabs(page) {
  await tabNav(page).waitFor({ state: 'visible', timeout: 15000 })
  await page.waitForTimeout(500)
}

/** Switch to a tab by its visible label (regex or string). */
export async function switchToTab(page, label) {
  await page.locator('.ant-tabs-tab', { hasText: label }).first().click()
  await page.waitForTimeout(1500)
}

export async function assertNoJsErrors(page, fn) {
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  await fn()
  const unexpected = errors.filter(
    (msg) => !KNOWN_ERRORS.some((known) => msg.includes(known))
  )
  expect(unexpected).toEqual([])
}
