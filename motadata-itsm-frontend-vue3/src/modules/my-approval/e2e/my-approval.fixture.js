import { test as base, expect } from '@playwright/test'

/**
 * Fixtures for the My Approval module E2E tests.
 *
 * Routes:
 *   /my-approval        → list.vue  (My Approvals list)
 *   /my-approval/:id    → detail.vue (Approval detail with actions)
 *
 * MCP-confirmed (live browser_snapshot at 1600px):
 *   List:
 *     Heading:     "My Approvals"
 *     Search:      input[placeholder="Select field to search..."]
 *     Status tabs: Pending (active) | Approved | Rejected | Ignored | Referred Back
 *     Columns:     Name, Type, Requested By, Subject, Status, Created Date, Actions
 *     Row actions: 👁️ View | ✅ Approve | ❌ Reject | ↩️ Refer Back
 *     API:         POST /myapproval/search/byqual
 *
 *   Detail (/my-approval/:id):
 *     Header:  "{Type-ID}: {Subject}" (e.g. "INC-89: New Laptop Request...")
 *     Tags:    "Approval Pending", "Overdue", "First Response Overdue",
 *              "Approval Requester: {name}"
 *     Actions: Approve (green) | Reject (red) | Refer Back (orange)
 *     Tabs:    Comments | Approval | Relations (N)
 *     Sidebar: SLA Status, Other Info
 */
export const test = base.extend({
  myApprovalPage: async ({ page }, use) => {
    await page.goto(MY_APPROVAL_URL)
    await page.waitForLoadState('domcontentloaded')
    await use(page)
  },
})

export { expect }

export const MY_APPROVAL_URL = '/my-approval'
export const MY_APPROVAL_API = '/myapproval/search/byqual'

export const KNOWN_ERRORS = [
  'Permission Denied', 'AxiosError', 'Request failed', 'Network Error',
  'Failed to load resource', 'ChatSocketProvider', 'xhr poll error',
  '<svg> attribute', '502', '401', '403',
  'ant-design-vue', 'is deprecated',
  'InvalidStateError', 'SockJS', 'Clear-Site-Data', 'Content-Security-Policy',
  'Unhandled error', 'is not a function', 'WebSocket connection to',
  'Failed to fetch', 'text/event-stream', 'X-Frame-Options', 'Refused to display',
]

export async function navigateTo(page, subPath) {
  const url = subPath ? `${MY_APPROVAL_URL}/${subPath}` : MY_APPROVAL_URL
  await page.goto(url, { waitUntil: 'domcontentloaded' })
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

export function waitForApprovalListResponse(page) {
  return page
    .waitForResponse(
      (resp) =>
        resp.url().includes(MY_APPROVAL_API) &&
        resp.request().method() === 'POST',
      { timeout: 20000 }
    )
    .catch(() => null)
}

/**
 * Discover a real approval ID from the list API + DOM.
 * Returns first record id as string, or null if none.
 */
export async function discoverApprovalId(page) {
  const respPromise = waitForApprovalListResponse(page)
  await navigateTo(page)
  const response = await respPromise

  // Try API response — exhaustive path search across all known server response shapes
  if (response && response.ok()) {
    try {
      const data = await response.json()
      const candidates = [
        data.objectList,
        data.items,
        data.list,
        data.data?.objectList,
        data.data?.items,
        data.data?.list,
        data.records,
        data.results,
        data.content,
        Array.isArray(data) ? data : null,
      ]
      for (const list of candidates) {
        if (Array.isArray(list) && list.length > 0) {
          const item = list[0]
          const id =
            item.id ??
            item.approvalId ??
            item.approverId ??
            item.ticketId ??
            item.requestId ??
            item.workOrderId
          if (id != null) return String(id)
        }
      }
    } catch { /* parse failed — fall through to DOM */ }
  }

  // DOM fallback — wait for table to render, then hunt every href
  await page.waitForTimeout(2000)

  // Collect all anchors on the page and match /my-approval/:id
  const allLinks = await page.locator('a').all()
  for (const link of allLinks) {
    const href = await link.getAttribute('href').catch(() => '')
    const match = (href || '').match(/\/my-approval\/(\d+)/)
    if (match) return match[1]
  }

  // Last resort — check data-id attributes on table rows
  const rows = page.locator('table tbody tr')
  const rowCount = await rows.count().catch(() => 0)
  for (let i = 0; i < Math.min(rowCount, 5); i++) {
    const dataId = await rows.nth(i).getAttribute('data-id').catch(() => null)
    if (dataId && /^\d+$/.test(dataId)) return dataId
  }

  return null
}
