import { test as base, expect } from '@playwright/test'

/**
 * Co-located E2E fixtures for the User Survey Response module (Dev-owned).
 *
 * SPECIAL CASE — this is a PUBLIC, token-gated single page.
 *   Route:  /user-survey-response   (user-survey-response-routes.js)
 *           meta: { public: true }, layout: 'LoginLayout'
 *   View:   views/survey-response-page.vue (the survey form)
 *
 * The entire form surface is gated behind a backend-generated `?uarToken=...`:
 *   • No token      → card header renders (translated labels), body shows a
 *                     skeleton loader (loading never resolves).
 *   • Invalid token → GET /api/public/user_survey/form?uarToken=... returns 401
 *                     → linkExpired card with the server `userMessage` (red h4).
 *   • Valid token   → dynamic survey form (custom fields + optional comment +
 *                     submit). Submit → confirm modal → POST saveresponse.
 *
 * Dev scope is intentionally narrow (smoke + public-access + i18n + invalid-token
 * negative). Valid-token form-render & submit need a real backend token → QA.
 *
 * MCP-VALIDATED: dev server was UP (curl → 200) during scaffold. Selectors,
 * API paths, and content strings were captured live via chrome-devtools MCP.
 */
export const test = base.extend({
  responsePage: async ({ page }, use) => {
    await navigateTo(page)
    await use(page)
  },
})

export { expect }

/** Public base path for the survey-response page. */
export const BASE_URL = '/user-survey-response'

/** API fragments (all under /api/public). */
export const FORM_API = '/public/user_survey/form' // GET ?uarToken=<token>
export const SAVE_API = '/public/user_survey/saveresponse' // POST ?uarToken=<token>

/** A deterministic invalid token — the backend rejects it with 401. */
export const INVALID_TOKEN = 'invalid-token-e2e-xyz'

/** Always-present container (main.vue wraps the routed view). */
export const MODULE_CONTAINER = '.user-survey-response-module'

export const KNOWN_ERRORS = [
  'Permission Denied', 'AxiosError', 'Request failed', 'Network Error',
  'Failed to load resource', 'ChatSocketProvider', 'xhr poll error',
  '<svg> attribute', '502', '401', '403', 'ant-design-vue', 'is deprecated',
  'InvalidStateError', 'SockJS', 'Clear-Site-Data', 'Content-Security-Policy',
  'Unhandled error', 'is not a function', 'Failed to fetch',
]

/**
 * Navigate to the survey-response page and wait for real content.
 * @param {import('@playwright/test').Page} page
 * @param {string} [token] - optional uarToken query value
 */
export async function navigateTo(page, token) {
  const url = token ? `${BASE_URL}?uarToken=${encodeURIComponent(token)}` : BASE_URL
  await page.goto(url)
  await page.waitForLoadState('domcontentloaded')
  await page.waitForFunction(
    () => {
      const app = document.querySelector('#app')
      return app && app.children.length > 0 && app.innerHTML.length > 100
    },
    { timeout: 15000 }
  )
  await page.waitForTimeout(2000)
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

/**
 * The "link expired / not authenticated" error heading shown when the token
 * is invalid. The text is a server `userMessage`, so we match the styled red
 * heading rather than pinning exact copy.
 */
export function errorHeading(page) {
  return page.locator('h4.text-secondary-red, .text-secondary-red').first()
}
