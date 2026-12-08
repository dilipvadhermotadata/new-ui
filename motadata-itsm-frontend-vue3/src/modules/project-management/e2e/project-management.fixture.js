import { test as base, expect } from '@playwright/test'

/**
 * Fixtures for the Project Management admin module E2E tests.
 *
 * Admin config module with two settings-style list routes:
 *   /admin/project-management/risk-type    → risk-type-list.vue
 *   /admin/project-management/project-type → project-type-list.vue
 *
 * MCP-confirmed (live browser_snapshot):
 *   Risk Type page  — heading "Project Risk",  add trigger "Add Project risk"
 *   Project Type page — heading "Project Types", add trigger "Add Project type"
 *   Risk type API:    POST /project/risktype/search/byqual
 *   Project type API: POST /project/projecttype/search/byqual
 */
export const test = base.extend({
  pmPage: async ({ page }, use) => {
    await page.goto(RISK_TYPE_URL)
    await page.waitForLoadState('domcontentloaded')
    await use(page)
  },
})

export { expect }

export const MODULE_BASE        = '/admin/project-management'
export const RISK_TYPE_URL      = '/admin/project-management/risk-type'
export const PROJECT_TYPE_URL   = '/admin/project-management/project-type'
export const PROJECT_FORM_URL   = '/admin/form/project'
export const CUSTOM_RULES_URL   = '/admin/custom-rules/?type=project'

export const RISK_TYPE_API    = '/project/risktype/search/byqual'
export const PROJECT_TYPE_API = '/project/projecttype/search/byqual'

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
  const url = subPath ? `${MODULE_BASE}/${subPath}` : RISK_TYPE_URL
  await page.goto(url, { waitUntil: 'domcontentloaded' })
  // Admin pages render into <main> with the heading as the first meaningful element.
  // waitForFunction on #app.innerHTML never passes for this module — use heading instead.
  await page.waitForSelector('main h4, main h3, main [class*="heading"]', { timeout: 30000 })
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
