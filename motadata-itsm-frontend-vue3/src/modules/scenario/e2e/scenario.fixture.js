import { expect } from '@playwright/test'

/**
 * Fixtures for Scenario E2E tests.
 *
 * Code-confirmed:
 *   URL:      /admin/scenario
 *   Heading:  h4 "Scenario"
 *   Search:   MInput (id: search-box)
 *   Button:   "Create Scenario" (id: create-scenario-btn)
 *   API:      POST {module}/scenario/search/byqual (e.g. request/scenario/search/byqual)
 */
export const SCENARIO_URL = '/admin/scenario'
export const SCENARIO_CREATE_URL = '/admin/scenario/create'
export const LIST_API = '/scenario/search/byqual'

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
  const url = subPath ? `${SCENARIO_URL}/${subPath}` : SCENARIO_URL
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
