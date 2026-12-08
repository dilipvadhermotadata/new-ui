import { test as base, expect } from '@playwright/test'

/**
 * Co-located E2E fixtures for the Request Management admin module (Dev-owned).
 *
 * This is an ADMIN / Settings module mounted under /admin. Base path
 * `/admin/request-management` redirects to the priority-matrix sub-page.
 * Four settings sub-pages, no CRUD list/detail.
 *
 * Selectors + content validated via chrome-devtools MCP against the live
 * server (E2E_BASE_URL) on 2026-06-03.
 */
export const test = base.extend({
  settingsPage: async ({ page }, use) => {
    await navigateTo(page, ROUTES.matrix)
    await use(page)
  },
})

export { expect }

/** Admin base for this module */
export const BASE_URL = '/admin/request-management'

/** Sub-routes (relative to BASE_URL) keyed by feature, with MCP-captured headers. */
export const ROUTES = {
  matrix: 'priority/matrix',
  feedback: 'feedback-setting',
  emailCommand: 'email-command-settings',
  source: 'source',
}

/** MCP-captured page header (h4) text per sub-route. */
export const PAGE_HEADERS = {
  [ROUTES.matrix]: 'Priority Matrix',
  [ROUTES.feedback]: 'Feedback Setting',
  [ROUTES.emailCommand]: 'Email Command Settings',
  [ROUTES.source]: 'Source',
}

/** All sub-routes as an iterable list — handy for smoke/refresh loops. */
export const ALL_ROUTES = Object.values(ROUTES)

export const KNOWN_ERRORS = [
  'Permission Denied', 'AxiosError', 'Request failed', 'Network Error',
  'Failed to load resource', 'ChatSocketProvider', 'xhr poll error',
  '<svg> attribute', '502', '401', '403', 'ant-design-vue', 'is deprecated',
  'InvalidStateError', 'SockJS', 'Clear-Site-Data', 'Content-Security-Policy',
  'Unhandled error', 'is not a function', 'Failed to fetch',
]

/**
 * Navigate to a request-management sub-route and wait for real content.
 * @param {import('@playwright/test').Page} page
 * @param {string} [subRoute] - one of ROUTES.* ; omit to hit the base (redirects).
 */
export async function navigateTo(page, subRoute) {
  const url = subRoute ? `${BASE_URL}/${subRoute}` : BASE_URL
  await page.goto(url)
  await page.waitForLoadState('domcontentloaded')
  await page.waitForFunction(
    () => {
      const app = document.querySelector('#app')
      return app && app.children.length > 0 && app.innerHTML.length > 100
    },
    { timeout: 15000 }
  )
  await page.waitForTimeout(1500)
}

/** The page header (h4) for any sub-page. */
export function pageHeader(page) {
  return page.locator('h4, .floto-page-header, [class*="page-header"]').first()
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
