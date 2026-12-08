import { test as base, expect } from '@playwright/test'

/**
 * Fixtures for the Chat Manager module E2E tests.
 *
 * Routes:
 *   /chat-manager  → list.vue (Chat Manager settings/list — standalone, not under /admin)
 *
 * Shape: Settings / List — no create/edit routes detected.
 */
export const test = base.extend({
  chatManagerPage: async ({ page }, use) => {
    await page.goto(CHAT_MANAGER_URL)
    await page.waitForLoadState('domcontentloaded')
    await use(page)
  },
})

export { expect }

export const CHAT_MANAGER_URL = '/chat-manager'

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
  const url = subPath ? `${CHAT_MANAGER_URL}/${subPath}` : CHAT_MANAGER_URL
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
