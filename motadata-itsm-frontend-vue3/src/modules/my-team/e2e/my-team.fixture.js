import { test as base, expect } from '@playwright/test'

/**
 * Fixtures for the My Team module E2E tests.
 *
 * Route:  /my-team  (single list route)
 * API:    POST /user/search/byqual
 *
 * MCP-confirmed (live browser_snapshot at 1600px):
 *   Heading:    "My Team"
 *   Search:     input[placeholder="Select field to search..."]
 *   Columns:    Name, Email, Contact No., Action
 *   Row IDs:    #column-selection-{username}
 *   Actions:    #delegate-approval-icon (all rows), #leave-icon (some rows)
 *
 * Delegate Approval drawer:
 *   Title:    member name, Toggle: "Delegate Approval", Buttons: Update + Cancel
 *
 * Mark Leave drawer:
 *   Title:    "Mark Leave"
 *   Required: Technician*, Leave Type*, Start Date*, End Date*
 *   Optional: Remarks textarea, Enable Work Delegation toggle
 *   Buttons:  Save + Cancel
 */
export const test = base.extend({
  myTeamPage: async ({ page }, use) => {
    await page.goto(MY_TEAM_URL)
    await page.waitForLoadState('domcontentloaded')
    await use(page)
  },
})

export { expect }

export const MY_TEAM_URL = '/my-team'
export const MY_TEAM_API = '/user/search/byqual'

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
  await page.goto(MY_TEAM_URL, { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(
    () => {
      const app = document.querySelector('#app')
      return app && app.children.length > 0 && app.innerHTML.length > 100
    },
    null,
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

export function waitForTeamListResponse(page) {
  return page
    .waitForResponse(
      (resp) =>
        resp.url().includes(MY_TEAM_API) &&
        (resp.request().method() === 'POST' || resp.request().method() === 'GET'),
      { timeout: 30000 }
    )
    .catch(() => null)
}
