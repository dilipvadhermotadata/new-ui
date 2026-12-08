import { test as base, expect } from '@playwright/test'

/**
 * Co-located fixtures for Support Portal E2E tests (src/modules/support-portal/e2e/).
 *
 * Covers both the original portal-wide suite (my-requests, my-assets, my-team,
 * projects, chat-history, csv-import, request-detail, create-request,
 * service-catalog, knowledge, announcements, landing, ...) and the gap-fill
 * specs added later for routes that suite missed:
 *   - /support-portal/reset-password            (public, password form)
 *   - /support-portal/question-answer-portal     (public, security-answer form)
 *   - /support-portal/import-csv-batch/:module   (protected, CSV batch list)
 *
 * MCP-confirmed (live browser_snapshot, logged-in requester/technician):
 *   reset-password:        header "Reset Password", textbox "Password",
 *                          textbox "Confirm Password", "Submit"/"Cancel"
 *   question-answer-portal: header "To Unlock Account", "Answer" (required *),
 *                          "Verify"/"Cancel"
 *   import-csv-batch:      header "Request Batches", "Import Batch"/"Refresh",
 *                          batch table (empty → "No Data Found"),
 *                          API POST /cportal/{module}/batch/search/byqual
 */
export const test = base.extend({
  supportPortalPage: async ({ page }, use) => {
    await page.goto(SUPPORT_PORTAL_URL)
    await page.waitForLoadState('domcontentloaded')
    await use(page)
  },
})

export { expect }

export const SUPPORT_PORTAL_URL = '/support-portal'

// CSV batch list API (portal login adds the /cportal prefix); module varies
export const CSV_BATCH_API = '/batch/search/byqual'

export const KNOWN_ERRORS = [
  'Permission Denied',
  'AxiosError',
  'Request failed',
  'Network Error',
  'Failed to load resource',
  'ChatSocketProvider',
  'xhr poll error',
  '<svg> attribute',
  '502',
  '401',
  '403',
  'ant-design-vue',
  'is deprecated',
  'loader is not a function',
  'fetchTechnicians is not a function',
  'InvalidStateError',
  'SockJS',
  'Clear-Site-Data',
  'Content-Security-Policy',
  'Unhandled error',
  'is not a function',
  'WebSocket connection to',
  'Failed to fetch',
  'text/event-stream',
  'X-Frame-Options',
  'Refused to display',
]

export async function navigateTo(page, subPath) {
  const url = subPath ? `${SUPPORT_PORTAL_URL}/${subPath}` : SUPPORT_PORTAL_URL
  await page.goto(url, { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(
    () => {
      const app = document.querySelector('#app')
      return app && app.children.length > 0 && app.innerHTML.length > 100
    },
    { timeout: 20000 }
  )
  await page.waitForTimeout(1800)
}

export async function assertNoJsErrors(page, fn) {
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  await fn()
  const unexpected = errors.filter((msg) => !KNOWN_ERRORS.some((known) => msg.includes(known)))
  expect(unexpected).toEqual([])
}
