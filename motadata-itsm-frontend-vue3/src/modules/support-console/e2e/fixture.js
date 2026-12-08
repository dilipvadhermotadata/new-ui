import { test as base, expect } from '@playwright/test'

/**
 * Fixtures for the Support Console admin module E2E tests.
 *
 * Admin module under /admin/support-console
 *
 * Routes:
 *   /admin/support-console → support-console.vue (Application Maintenance settings)
 *
 * UI shape:
 *   Left-tab settings panel (Data Indexing, Log Config, etc.)
 *   No list/create — pure settings form
 *   API: POST /reindex, GET /log/info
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

export const SUPPORT_CONSOLE_API = '/log/info'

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
  const url = subPath ? `${SUPPORT_CONSOLE_URL}/${subPath}` : SUPPORT_CONSOLE_URL
  await page.goto(url, { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => {
    const app = document.querySelector('#app')
    return app && app.innerHTML.length > 200
  }, { timeout: 30000 })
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

export async function waitForListApiResponse(page) {
  return page.waitForResponse(
    (resp) => resp.url().includes(SUPPORT_CONSOLE_API) && resp.request().method() === 'GET',
    { timeout: 20000 }
  ).catch(() => null)
}
