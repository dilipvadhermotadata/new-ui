import { test as base, expect } from '@playwright/test'

/**
 * Fixtures for the Smart Suggestion module E2E tests.
 *
 * Routes:
 *   /admin/smart-suggestions  → list.vue (Smart Suggestions settings — single route)
 *
 * Shape: Settings / Form-only — no create/edit routes detected.
 */
export const test = base.extend({
  smartSuggestionPage: async ({ page }, use) => {
    await page.goto(SMART_SUGGESTION_URL)
    await page.waitForLoadState('domcontentloaded')
    await use(page)
  },
})

export { expect }

export const SMART_SUGGESTION_URL = '/admin/smart-suggestions'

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
  const url = subPath ? `${SMART_SUGGESTION_URL}/${subPath}` : SMART_SUGGESTION_URL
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
  const unexpectedErrors = errors.filter(
    (msg) => !KNOWN_ERRORS.some((known) => msg.includes(known))
  )
  expect(unexpectedErrors).toEqual([])
}
