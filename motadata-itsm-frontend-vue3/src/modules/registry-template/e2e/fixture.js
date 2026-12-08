import { test as base, expect } from '@playwright/test'

/**
 * Fixtures for the Registry Template admin module E2E tests.
 *
 * Admin module under /admin/registry-template
 *
 * Routes:
 *   /admin/registry-template            → list.vue
 *   /admin/registry-template/create     → create.vue
 *   /admin/registry-template/edit/:id   → edit.vue
 *
 * UI shape:
 *   AdminPage with FlotoCrudContainer as-table
 *   Search input (#search-box) + "Add Registry Template" button
 *   API: POST /deployment/registry/search/byqual
 */
export const test = base.extend({
  registryTemplatePage: async ({ page }, use) => {
    await page.goto(REGISTRY_TEMPLATE_URL)
    await page.waitForLoadState('domcontentloaded')
    await use(page)
  },
})

export { expect }

export const REGISTRY_TEMPLATE_URL = '/admin/registry-template'
export const REGISTRY_TEMPLATE_CREATE_URL = '/admin/registry-template/create'

export const REGISTRY_TEMPLATE_LIST_API = '/deployment/registry/search/byqual'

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
  const url = subPath ? `${REGISTRY_TEMPLATE_URL}/${subPath}` : REGISTRY_TEMPLATE_URL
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
    (resp) => resp.url().includes(REGISTRY_TEMPLATE_LIST_API) && resp.request().method() === 'POST',
    { timeout: 20000 }
  ).catch(() => null)
}
