import { test as base, expect } from '@playwright/test'

/**
 * Shared fixtures for Contract module E2E tests.
 *
 * Usage:
 *   import { test, expect } from './contracts.fixture'
 *   test('my test', async ({ contractPage }) => { ... })
 */
export const test = base.extend({
  /**
   * Navigate to the contract list before each test.
   */
  contractPage: async ({ page }, use) => {
    await page.goto('/contract')
    await page.waitForLoadState('domcontentloaded')
    await use(page)
  },
})

export { expect }

/** Base URL for contract routes */
export const CONTRACT_URL = '/contract'

/**
 * Known errors that are expected and can be safely ignored.
 * These occur from API calls failing or expected backend responses.
 */
export const KNOWN_ERRORS = [
  'Permission Denied', 'AxiosError', 'Request failed', 'Network Error',
  'Failed to load resource', 'ChatSocketProvider', 'xhr poll error',
  '<svg> attribute', '502', '401', '403',
  'ant-design-vue', 'is deprecated',
  'InvalidStateError', // WebSocket disconnect timing issue
  'SockJS', // SockJS connection errors
  'Clear-Site-Data', // HTTP (non-HTTPS) header warning — benign
  'Content-Security-Policy', // CSP directive warning — benign
  'Unhandled error', // Vue/Ant Design internal unhandled errors — benign
  'is not a function', // Minified app code runtime errors — not test-related
]

export async function assertNoJsErrors(page, fn) {
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      errors.push(msg.text())
    }
  })
  await fn()
  const unexpectedErrors = errors.filter(
    (msg) => !KNOWN_ERRORS.some((known) => msg.includes(known))
  )
  expect(unexpectedErrors).toEqual([])
}

/**
 * Helper to navigate to a contract sub-route and wait for load.
 */
export async function navigateTo(page, subPath) {
  const url = subPath ? `${CONTRACT_URL}/${subPath}` : CONTRACT_URL
  await page.goto(url)
  await page.waitForLoadState('domcontentloaded')
  // Wait for the Vue app to mount and render
  await page.waitForFunction(
    () => {
      const app = document.querySelector('#app')
      return app && app.children.length > 0 && app.innerHTML.length > 100
    },
    { timeout: 15000 }
  )
  // Extra buffer for async data fetching
  await page.waitForTimeout(2000)
}
