import { expect } from '@playwright/test'

/**
 * Fixtures for Auto Ticket Create (Incident Scheduler) E2E tests.
 *
 * Code-confirmed:
 *   URL:      /admin/auto-ticket-create
 *   Heading:  h4 "Incident Scheduler" (breadcrumbKey: 'incident_scheduler')
 *   Button:   "Create Incident Schedule" (id: create-incident-schedule-btn)
 *   API:      POST /request/autoticketcreate/search/byqual
 */
export const AUTO_TICKET_CREATE_URL = '/admin/auto-ticket-create'
export const AUTO_TICKET_CREATE_CREATE_URL = '/admin/auto-ticket-create/create'
export const LIST_API = '/request/autoticketcreate/search/byqual'

export const KNOWN_ERRORS = [
  'Permission Denied', 'AxiosError', 'Request failed', 'Network Error',
  'Failed to load resource', 'ChatSocketProvider', 'xhr poll error',
  '<svg> attribute', '502', '401', '403',
  'ant-design-vue', 'is deprecated',
  'InvalidStateError', 'SockJS', 'Clear-Site-Data', 'Content-Security-Policy',
  'Unhandled error', 'is not a function', 'WebSocket connection to',
  'Failed to fetch', 'text/event-stream', 'X-Frame-Options', 'Refused to display',
]

export async function navigateTo(page, subPath = '') {
  const url = subPath
    ? `${AUTO_TICKET_CREATE_URL}/${subPath}`
    : AUTO_TICKET_CREATE_URL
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

export function waitForListApiResponse(page) {
  return page
    .waitForResponse(
      (resp) =>
        resp.url().includes(LIST_API) && resp.request().method() === 'POST',
      { timeout: 20000 }
    )
    .catch(() => null)
}
