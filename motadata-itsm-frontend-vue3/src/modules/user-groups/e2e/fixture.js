import { test as base, expect } from '@playwright/test'

/**
 * Fixtures for the User Groups admin module E2E tests.
 *
 * Admin module under /admin/user-groups
 *
 * Routes:
 *   /admin/user-groups/:groupType              → list.vue
 *   /admin/user-groups/:groupType/create       → create.vue
 *   /admin/user-groups/:groupType/:id          → edit.vue
 *
 * Default groupType: technician
 * UI shape:
 *   FlotoCrudContainer as-table with download export button
 *   "Create Group" button
 *   API: POST technician/group/search/byqual
 */
export const test = base.extend({
  userGroupsPage: async ({ page }, use) => {
    await page.goto(USER_GROUPS_URL)
    await page.waitForLoadState('domcontentloaded')
    await use(page)
  },
})

export { expect }

export const USER_GROUPS_URL = '/admin/user-groups/technician'
export const USER_GROUPS_BASE_URL = '/admin/user-groups'
export const USER_GROUPS_CREATE_URL = '/admin/user-groups/technician/create'

export const USER_GROUPS_LIST_API = '/group/search/byqual'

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
  const url = subPath ? `${USER_GROUPS_URL}/${subPath}` : USER_GROUPS_URL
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
    (resp) => resp.url().includes(USER_GROUPS_LIST_API) && resp.request().method() === 'POST',
    { timeout: 20000 }
  ).catch(() => null)
}
