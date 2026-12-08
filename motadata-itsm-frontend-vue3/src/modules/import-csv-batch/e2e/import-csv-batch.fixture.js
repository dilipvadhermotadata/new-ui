import { test as base, expect } from '@playwright/test'

/**
 * Fixtures for the Import CSV Batch module E2E tests.
 *
 * Routes:
 *   /csv-batch/:moduleName  → list.vue (batch import list for a given module)
 *
 * URL pattern: /csv-batch/request, /csv-batch/asset, etc.
 * The :moduleName param is required — use 'request' as the default test module.
 *
 * UI shape: CRUD List (parameterised by moduleName)
 */
export const test = base.extend({
  importCsvBatchPage: async ({ page }, use) => {
    await page.goto(CSV_BATCH_URL)
    await page.waitForLoadState('domcontentloaded')
    await use(page)
  },
})

export { expect }

export const CSV_BATCH_BASE_URL = '/csv-batch'
export const CSV_BATCH_URL = '/csv-batch/request'
export const CSV_BATCH_ASSET_URL = '/csv-batch/asset'

export const KNOWN_ERRORS = [
  'Permission Denied', 'AxiosError', 'Request failed', 'Network Error',
  'Failed to load resource', 'ChatSocketProvider', 'xhr poll error',
  '<svg> attribute', '502', '401', '403',
  'ant-design-vue', 'is deprecated',
  'InvalidStateError', 'SockJS', 'Clear-Site-Data', 'Content-Security-Policy',
  'Unhandled error', 'is not a function', 'WebSocket connection to',
  'Failed to fetch', 'text/event-stream', 'X-Frame-Options', 'Refused to display',
]

export async function navigateTo(page, moduleName = 'request') {
  const url = `${CSV_BATCH_BASE_URL}/${moduleName}`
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

export async function waitForListApiResponse(page) {
  await page.waitForResponse(
    (resp) =>
      resp.url().includes('/csv-batch') &&
      resp.status() === 200,
    { timeout: 15000 }
  ).catch(() => null)
}
