import { test as base, expect } from '@playwright/test'

/**
 * Fixtures for the Approval Workflow admin module E2E tests.
 *
 * Admin module under /admin/approval-workflow/ (directRoutesAvailable: false)
 *
 * MCP-confirmed (live browser_snapshot at 1600px):
 *   List:   heading "Approval Workflow", search input[placeholder="Search"]
 *           module tabs: Request, Problem, Change, Release, Asset, etc.
 *           buttons: "Approval Setting", "Create Approval workflow"
 *           API: POST /{moduleName}/approvalworkflow/search/byqual
 *   Create: heading "Create Approval Workflow"
 *           required: input[placeholder="Name"] ("Approval Workflow Name *")
 *           sections: Module tabs, Condition (Add Condition Group), Approvals (Add Stage)
 *           buttons: Create (blue), Cancel
 *           URL: /admin/approval-workflow/create
 *   Edit:   URL: /admin/approval-workflow/:moduleName/:id
 */
export const test = base.extend({
  approvalPage: async ({ page }, use) => {
    await page.goto(APPROVAL_URL)
    await page.waitForLoadState('domcontentloaded')
    await use(page)
  },
})

export { expect }

export const APPROVAL_URL = '/admin/approval-workflow'
export const APPROVAL_CREATE_URL = '/admin/approval-workflow/create'

// API pattern: POST /request/approvalworkflow/search/byqual (module varies)
export const APPROVAL_SEARCH_API = '/approvalworkflow/search/byqual'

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
  const url = subPath ? `${APPROVAL_URL}/${subPath}` : APPROVAL_URL
  await page.goto(url, { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('main h4, main h3, main [class*="heading"]', { timeout: 30000 })
  await page.waitForTimeout(1000)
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
 * Ensure at least one approval workflow exists.
 * Intercepts the search API URL, checks for records, creates one if empty.
 * Returns { moduleName, id } for navigation to the edit page.
 */
export async function ensureApprovalWorkflowExists(page) {
  // Intercept the real search request to capture URL base + auth headers
  let createBase = null
  let authHeaders = {}

  const reqPromise = page.waitForRequest(
    (req) => req.url().includes(APPROVAL_SEARCH_API) && req.method() === 'POST',
    { timeout: 20000 }
  ).catch(() => null)
  const respPromise = page.waitForResponse(
    (resp) => resp.url().includes(APPROVAL_SEARCH_API) && resp.request().method() === 'POST',
    { timeout: 20000 }
  ).catch(() => null)

  await navigateTo(page)

  const [searchReq, searchResp] = await Promise.all([reqPromise, respPromise])

  if (searchReq) {
    // e.g. http://host/request/approvalworkflow/search/byqual → http://host/request/approvalworkflow
    createBase = searchReq.url().replace('/search/byqual', '')
    const hdrs = searchReq.headers()
    for (const key of ['authorization', 'x-requested-with', 'x-tenant-id']) {
      if (hdrs[key]) authHeaders[key] = hdrs[key]
    }
  }

  // Check existing records
  if (searchResp && searchResp.ok()) {
    try {
      const data = await searchResp.json()
      const list = data.objectList || data.items || data.list || []
      if (list.length > 0) return { moduleName: 'request', id: String(list[0].id) }
    } catch { /* parse failed */ }
  }

  // No records — create a minimal request approval workflow
  if (createBase && authHeaders.authorization) {
    try {
      const response = await page.request.post(createBase, {
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        data: { name: 'E2E Test Approval Workflow' },
      })
      if (response.ok()) {
        const data = await response.json().catch(() => null)
        if (data && data.id) return { moduleName: 'request', id: String(data.id) }
      }
    } catch { /* creation failed */ }
  }

  return null
}
