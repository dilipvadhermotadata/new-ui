import { test as base, expect } from '@playwright/test'

/**
 * Fixtures for the Custom Rules admin module E2E tests.
 *
 * Admin module under /admin/custom-rules (query param ?type= selects module)
 *
 * Routes:
 *   /admin/custom-rules   → list.vue (tabs: Closure Rules, Note Rules, Dialog Rules)
 *
 * UI shape:
 *   List:   FlotoModuleTabs for module selection (Request, Problem, Change, etc.)
 *           MTab for rule type: Closure Rules | Note Rules | Dialog Rules
 *           inline rule management per tab
 *           API: POST /{moduleName}/closurerule/search/byqual (varies by rule type)
 */
export const test = base.extend({
  customRulesPage: async ({ page }, use) => {
    await page.goto(CUSTOM_RULES_URL)
    await page.waitForLoadState('domcontentloaded')
    await use(page)
  },
})

export { expect }

export const CUSTOM_RULES_URL = '/admin/custom-rules'

export const CUSTOM_RULES_API = '/closurerule/search/byqual'

export const KNOWN_ERRORS = [
  'Permission Denied', 'AxiosError', 'Request failed', 'Network Error',
  'Failed to load resource', 'ChatSocketProvider', 'xhr poll error',
  '<svg> attribute', '502', '401', '403',
  'ant-design-vue', 'is deprecated',
  'InvalidStateError', 'SockJS', 'Clear-Site-Data', 'Content-Security-Policy',
  'Unhandled error', 'is not a function', 'WebSocket connection to',
  'Failed to fetch', 'text/event-stream', 'X-Frame-Options', 'Refused to display',
]

export async function navigateTo(page) {
  await page.goto(CUSTOM_RULES_URL, { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('main [role="tab"], main [class*="tab"], main [class*="module-tab"]', { timeout: 30000 })
  await page.waitForTimeout(1000)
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
