import { test as base, expect } from '@playwright/test'

/**
 * Fixtures for the Custom Scope admin module E2E tests.
 *
 * Admin module under /admin/access-scope
 *
 * Routes:
 *   /admin/access-scope          → list.vue (Custom Scope list with left tabs)
 *   /admin/access-scope/create   → create.vue
 *   /admin/access-scope/edit/:id → edit.vue
 *
 * UI shape:
 *   Left-tab navigation by module type (Ticket, Asset, etc.)
 *   FlotoCrudContainer as-table with search + filter
 *   "Add Custom Scope" button
 *   API: POST /{moduleName}/customscope/search/byqual
 */
export const test = base.extend({
  customScopePage: async ({ page }, use) => {
    await page.goto(CUSTOM_SCOPE_URL)
    await page.waitForLoadState('domcontentloaded')
    await use(page)
  },
})

export { expect }

export const CUSTOM_SCOPE_URL = '/admin/access-scope'
export const CUSTOM_SCOPE_CREATE_URL = '/admin/access-scope/create'

export const CUSTOM_SCOPE_LIST_API = '/customscope/search/byqual'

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

export async function navigateTo(page, subPath = '') {
  const url = subPath ? `${CUSTOM_SCOPE_URL}/${subPath}` : CUSTOM_SCOPE_URL
  await page.goto(url, { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(
    () => {
      const app = document.querySelector('#app')
      return app && app.innerHTML.length > 200
    },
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
  const unexpected = errors.filter((msg) => !KNOWN_ERRORS.some((known) => msg.includes(known)))
  expect(unexpected).toEqual([])
}

export async function waitForListApiResponse(page) {
  return page
    .waitForResponse(
      (resp) => resp.url().includes(CUSTOM_SCOPE_LIST_API) && resp.request().method() === 'POST',
      { timeout: 20000 }
    )
    .catch(() => null)
}
