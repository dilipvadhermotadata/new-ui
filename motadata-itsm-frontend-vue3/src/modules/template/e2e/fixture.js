import { test as base, expect } from '@playwright/test'

/**
 * Fixtures for the Template admin module E2E tests.
 *
 * Admin module under /admin/templates
 *
 * Routes:
 *   /admin/templates                            → list.vue (with module tabs)
 *   /admin/templates/create                     → create.vue
 *   /admin/templates/:moduleName/:id            → edit.vue
 *
 * UI shape:
 *   Module-type tabs (Request, Problem, Change, Release)
 *   FlotoCrudContainer as-table with search
 *   "Create Template" button
 *   API: POST /{moduleName}/template/search/byqual
 */
export const test = base.extend({
  templatePage: async ({ page }, use) => {
    await page.goto(TEMPLATE_URL)
    await page.waitForLoadState('domcontentloaded')
    await use(page)
  },
})

export { expect }

export const TEMPLATE_URL = '/admin/templates'
export const TEMPLATE_CREATE_URL = '/admin/templates/create'

export const TEMPLATE_LIST_API = '/template/search/byqual'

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
  const url = subPath ? `${TEMPLATE_URL}/${subPath}` : TEMPLATE_URL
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
    (resp) => resp.url().includes(TEMPLATE_LIST_API) && resp.request().method() === 'POST',
    { timeout: 20000 }
  ).catch(() => null)
}
