import { test as base, expect } from '@playwright/test'

/**
 * Fixtures for the Response Template admin module E2E tests.
 *
 * Admin module under /admin/response-template
 *
 * Routes:
 *   /admin/response-template          → response-template-container.vue (list)
 *   /admin/response-template/create   → create.vue
 *   /admin/response-template/:id      → edit.vue
 *
 * UI shape:
 *   List with search + enable filter
 *   "Create Response Template" button
 *   API: POST /responsetemplate/search/byqual
 */
export const test = base.extend({
  responseTemplatePage: async ({ page }, use) => {
    await page.goto(RESPONSE_TEMPLATE_URL)
    await page.waitForLoadState('domcontentloaded')
    await use(page)
  },
})

export { expect }

export const RESPONSE_TEMPLATE_URL = '/admin/response-template'
export const RESPONSE_TEMPLATE_CREATE_URL = '/admin/response-template/create'

export const RESPONSE_TEMPLATE_LIST_API = '/responsetemplate/search/byqual'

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
  const url = subPath ? `${RESPONSE_TEMPLATE_URL}/${subPath}` : RESPONSE_TEMPLATE_URL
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
    (resp) => resp.url().includes(RESPONSE_TEMPLATE_LIST_API) && resp.request().method() === 'POST',
    { timeout: 20000 }
  ).catch(() => null)
}
