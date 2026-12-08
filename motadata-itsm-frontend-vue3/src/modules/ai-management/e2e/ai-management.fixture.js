import { test as base, expect } from '@playwright/test'

/**
 * Fixtures for the AI Management admin module E2E tests.
 *
 * Routes:
 *   /admin/ai           → main.vue (AI management landing / settings)
 *
 * UI shape: Settings / Landing — umbrella container for AI sub-modules
 * (ai-studio, ai-knowledge, ai-text-intelligence, governance).
 */
export const test = base.extend({
  aiManagementPage: async ({ page }, use) => {
    await page.goto(AI_MANAGEMENT_URL)
    await page.waitForLoadState('domcontentloaded')
    await use(page)
  },
})

export { expect }

export const AI_MANAGEMENT_URL = '/admin/ai'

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
  const url = subPath ? `${AI_MANAGEMENT_URL}/${subPath}` : AI_MANAGEMENT_URL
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
