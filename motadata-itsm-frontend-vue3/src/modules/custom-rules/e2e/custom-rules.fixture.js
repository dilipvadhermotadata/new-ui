import { test as base, expect } from '@playwright/test'

/**
 * Shared fixtures for the Custom Rules admin module E2E tests.
 *
 * Custom Rules is a tabbed CRUD-List admin child module
 * (directRoutesAvailable:false) mounted under /admin/custom-rules. It has a
 * single route whose content is selected by a `?type=<entity>` query param:
 *
 *   /admin/custom-rules?type=<entity>   (list.vue)
 *
 * The page renders a "Custom Rules" header, an OUTER set of entity tabs
 * (Knowledge, Purchase, … — license dependent) and, inside the active entity,
 * an INNER set of rule-stage tabs (e.g. for knowledge: Publish Rules / Delete
 * Rules / Restore Rules). Each inner tab lists rules and supports inline CRUD.
 * The load fires GET /api/<type>/closerrule/<rule>.
 *
 * Live capture on the QA server (pmg user) confirmed:
 *     /admin/custom-rules?type=knowledge  → renders (tabs Knowledge/Purchase +
 *                                            Publish/Delete/Restore Rules)
 *     /admin/custom-rules?type=purchase   → renders (Sent for Approval/Closed)
 *     /admin/custom-rules?type=request    → redirects to ?type=knowledge default
 * The QA env has NO custom-rule records — lists are empty, so specs assert the
 * tab structure + header, never a row count. Rule create/edit/delete workflows
 * are QA-owned.
 */
export const test = base.extend({
  customRulesPage: async ({ page }, use) => {
    await navigateToType(page)
    await use(page)
  },
})

export { expect }

/** Base URL for custom-rules (mounted under /admin). */
export const MODULE_URL = '/admin/custom-rules'

/** Live-confirmed entity type that renders for the QA user. */
export const DEFAULT_TYPE = 'knowledge'
export const KNOWLEDGE_URL = `${MODULE_URL}?type=knowledge`
export const PURCHASE_URL = `${MODULE_URL}?type=purchase`

/** Load endpoint pattern: GET /api/<type>/closerrule/<rule>. */
export const RULE_API_RE = /\/closerrule\//

/**
 * Known errors that are expected and can be safely ignored — same standard
 * list used by the form-rules / registry-template / ticket fixtures.
 */
export const KNOWN_ERRORS = [
  'Permission Denied',
  'AxiosError',
  'Request failed',
  'Network Error',
  'Failed to load resource',
  'ChatSocketProvider',
  'xhr poll error',
  '<svg> attribute',
  '502',
  '401',
  '403',
  'ant-design-vue',
  'is deprecated',
  'InvalidStateError',
  'SockJS',
  'Clear-Site-Data',
  'Content-Security-Policy',
  'Unhandled error',
  'is not a function',
  'WebSocket connection to',
  'Failed to fetch',
]

/** Navigate to /admin/custom-rules?type=<type> and wait for the shell to paint. */
export async function navigateToType(page, type = DEFAULT_TYPE) {
  await page.goto(`${MODULE_URL}?type=${type}`, {
    waitUntil: 'domcontentloaded',
    timeout: 90000,
  })
  await page.waitForFunction(
    () => {
      const app = document.querySelector('#app')
      return app && app.children.length > 0 && app.innerHTML.length > 100
    },
    null,
    { timeout: 30000 }
  )
  await page.waitForTimeout(2500)
}

/**
 * Wait for the custom-rules page to settle. Anchors on the "Custom Rules"
 * header (h4) which is present for every entity type.
 */
export async function waitForRulesLoad(page) {
  await page
    .getByRole('heading', { name: 'Custom Rules', exact: true })
    .first()
    .waitFor({ state: 'visible', timeout: 15000 })
  await page.waitForFunction(
    () => document.querySelectorAll('.ant-skeleton').length === 0,
    null,
    { timeout: 15000 }
  )
  await page.waitForTimeout(500)
}

/** Assert that an action produces no unexpected JavaScript errors. */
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
