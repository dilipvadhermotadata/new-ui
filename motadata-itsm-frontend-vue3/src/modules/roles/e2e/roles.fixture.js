import { test as base, expect } from '@playwright/test'

/**
 * Fixtures for the Roles module E2E tests.
 *
 * Routes:
 *   /admin/roles         → list.vue  (Roles list)
 *   /admin/roles/create  → create.vue (Create Role form)
 *   /admin/roles/:id     → edit.vue   (Edit Role form)
 *
 * Shape: CRUD List
 * API: POST /role/search/byqual (or /role/{moduleName}/search/byqual)
 */
export const test = base.extend({
  rolesPage: async ({ page }, use) => {
    await page.goto(ROLES_URL)
    await page.waitForLoadState('domcontentloaded')
    await use(page)
  },
})

export { expect }

export const ROLES_URL = '/admin/roles'
export const ROLES_CREATE_URL = '/admin/roles/create'

export const LIST_API = '/role/search/byqual'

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
  const url = subPath ? `${ROLES_URL}/${subPath}` : ROLES_URL
  await page.goto(url, { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(
    () => {
      const app = document.querySelector('#app')
      return app && app.children.length > 0 && app.innerHTML.length > 100
    },
    null,
    { timeout: 30000 }
  )
  await page.waitForTimeout(1000)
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

export function waitForListApiResponse(page) {
  return page.waitForResponse(
    (resp) => resp.url().includes(LIST_API) && resp.request().method() === 'POST',
    { timeout: 20000 }
  ).catch(() => null)
}
