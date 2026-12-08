import { test as base, expect } from '@playwright/test'

/**
 * Fixtures for the Support Console ("Application Maintenance") admin module.
 *
 * Admin module under /admin/support-console/ (directRoutesAvailable: false).
 * Single route → support-console.vue, a left-MTab maintenance console.
 * main.vue gates on the `admin.organization` permission (else replaces to 404).
 *
 * MCP-confirmed (live browser_snapshot, Technician Portal, non-SaaS default tenant):
 *   header   heading "Application Maintenance" (h4)
 *   breadcrumb  Admin / Organization / Application Maintenance
 *   tabs (role=tab): "Data Indexing" (selected), "Language Preference",
 *     "Database Backup", "Data Archiving", "Product License", "Log Configuration",
 *     "Log Download", "Network Diagnosis", "Application Monitoring"
 *   Data Indexing pane: module checkboxes (All, Request, Problem, ...) +
 *     button "Reindex" (DISABLED until a module is checked)
 *   Network Diagnosis pane: Ping/Telnet/Traceroute/DNS radios, "IP Address"
 *     (required *), button "Submit", button "Reset"
 *
 * NOTE: some tabs are license/SaaS-conditional; no single page-load API fires
 * (each tab fetches on demand).
 */
export const test = base.extend({
  supportConsolePage: async ({ page }, use) => {
    await page.goto(SUPPORT_CONSOLE_URL)
    await page.waitForLoadState('domcontentloaded')
    await use(page)
  },
})

export { expect }

export const SUPPORT_CONSOLE_URL = '/admin/support-console'

export const KNOWN_ERRORS = [
  'Permission Denied', 'AxiosError', 'Request failed', 'Network Error',
  'Failed to load resource', 'ChatSocketProvider', 'xhr poll error',
  '<svg> attribute', '502', '401', '403',
  'ant-design-vue', 'is deprecated',
  'InvalidStateError', 'SockJS', 'Clear-Site-Data', 'Content-Security-Policy',
  'Unhandled error', 'is not a function', 'WebSocket connection to',
  'Failed to fetch', 'text/event-stream', 'X-Frame-Options', 'Refused to display',
]

export async function navigateTo(page) {
  await page.goto(SUPPORT_CONSOLE_URL, { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(
    () => {
      const app = document.querySelector('#app')
      return app && app.children.length > 0 && app.innerHTML.length > 200
    },
    { timeout: 30000 }
  )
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

/**
 * Switch to a console tab by its visible label and wait for the pane to mount.
 * Returns the tab locator so callers can assert aria-selected.
 */
export async function openTab(page, label) {
  const tab = page.getByRole('tab', { name: label, exact: true }).first()
  await tab.click()
  await page.waitForTimeout(1200)
  return tab
}
