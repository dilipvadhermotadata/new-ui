import { test as base, expect } from '@playwright/test'

/**
 * Fixtures for the Users admin module E2E tests.
 *
 * Admin module under /admin/users
 *
 * Routes:
 *   /admin/users/:userType              → list.vue
 *   /admin/users/:userType/create       → create.vue
 *   /admin/users/:userType/:id          → edit.vue
 *
 * Default userType: technician
 * UI shape:
 *   FlotoCrudContainer with search, filter dropdown, bulk import
 *   "Add Technician" / "Add Requester" button
 *   API: POST technician/search/byqual
 */
export const test = base.extend({
  usersPage: async ({ page }, use) => {
    await page.goto(USERS_URL)
    await page.waitForLoadState('domcontentloaded')
    await use(page)
  },
})

export { expect }

export const USERS_URL = '/admin/users/technician'
export const USERS_BASE_URL = '/admin/users'
export const USERS_CREATE_URL = '/admin/users/technician/create'

export const USERS_LIST_API = '/search/byqual'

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
  const url = subPath ? `${USERS_URL}/${subPath}` : USERS_URL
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
    (resp) => resp.url().includes(USERS_LIST_API) && resp.request().method() === 'POST',
    { timeout: 20000 }
  ).catch(() => null)
}
