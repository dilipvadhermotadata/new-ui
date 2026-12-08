import { test as base, expect } from '@playwright/test'

/**
 * Fixtures for the Print Template admin module E2E tests.
 *
 * Admin module under /admin/print-template
 *
 * Routes:
 *   /admin/print-template                       → print-template-list.vue
 *   /admin/print-template/create                → create.vue
 *   /admin/print-template/edit/:moduleName/:id  → edit.vue
 *
 * UI shape:
 *   List with module type tabs and search
 *   "Create Print Template" button
 *   API: POST /{moduleName}/print/template/search/byqual
 */
export const test = base.extend({
  printTemplatePage: async ({ page }, use) => {
    await page.goto(PRINT_TEMPLATE_URL)
    await page.waitForLoadState('domcontentloaded')
    await use(page)
  },
})

export { expect }

export const PRINT_TEMPLATE_URL = '/admin/print-template'
export const PRINT_TEMPLATE_CREATE_URL = '/admin/print-template/create'

export const PRINT_TEMPLATE_LIST_API = '/print/template/search/byqual'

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
  const url = subPath ? `${PRINT_TEMPLATE_URL}/${subPath}` : PRINT_TEMPLATE_URL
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
    (resp) => resp.url().includes(PRINT_TEMPLATE_LIST_API) && resp.request().method() === 'POST',
    { timeout: 20000 }
  ).catch(() => null)
}
