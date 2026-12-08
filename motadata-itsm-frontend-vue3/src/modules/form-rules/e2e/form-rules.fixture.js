import { test as base, expect } from '@playwright/test'

/**
 * Shared fixtures for the Form Rules admin module E2E tests.
 *
 * Form Rules is a CRUD-List admin child module (directRoutesAvailable: false)
 * whose routes are imported into admin-routes.js and mounted under
 * /admin/form-rules. Two list surfaces exist:
 *
 *   /admin/form-rules/:moduleName   (list.vue — per-entity form rules,
 *                                    POST <moduleName>/formrule/search/byqual)
 *   /admin/form-rules/custom-script (custom-script.vue — automation scripts)
 *
 * Both use FlotoCrudContainer (`as-table`) with INLINE create/edit (form-width
 * 65%) — there are no separate create/detail routes. The "Create ..." button
 * opens the inline form in place.
 *
 * `:moduleName` is license/permission-gated. Live MCP/probe capture on the QA
 * server (pmg user) confirmed:
 *     /admin/form-rules/task           → renders (header "Task Form Rules")
 *     /admin/form-rules/custom-script  → renders (header "Custom Script")
 *     request | problem | change | asset → redirect to /404 for this account.
 * The specs therefore anchor on `task` and `custom-script`. If your environment
 * gates `task`, swap LIST_MODULE_NAME below for an entity your license allows.
 *
 * The QA environment has NO form-rule / custom-script records — both lists show
 * the "No Data Found" empty state. Specs assert the empty-state + structural
 * chrome (header / search / add button), never a row count.
 */
export const test = base.extend({
  formRulesPage: async ({ page }, use) => {
    await navigateToList(page)
    await use(page)
  },
})

export { expect }

/** Base URL for form-rules routes (mounted under /admin). */
export const MODULE_URL = '/admin/form-rules'

/** Live-confirmed entity whose form-rules list renders for the QA user. */
export const LIST_MODULE_NAME = 'task'
export const LIST_URL = `${MODULE_URL}/${LIST_MODULE_NAME}`
export const CUSTOM_SCRIPT_URL = `${MODULE_URL}/custom-script`

/**
 * List page headers. Matched as regexes because the singular/plural wording has
 * changed once already ("Task Form Rules" → "Task Form Rule") and pinning the
 * exact string broke every test that merely waits for the page to settle.
 */
export const LIST_HEADER = /^Task Form Rules?$/
export const CUSTOM_SCRIPT_HEADER = /^Custom Scripts?$/

/** Page-load search endpoint (POST <moduleName>/formrule/search/byqual). */
export const SEARCH_API_RE = /\/formrule\/search\/byqual(\?|$)/

/**
 * Known errors that are expected and can be safely ignored — same standard
 * list used by the registry-template / packages / patch / ticket fixtures.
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

/** Navigate to a form-rules sub-path and wait for the SPA shell to paint. */
export async function navigateToUrl(page, url) {
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 90000 })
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

/** Navigate to the per-entity form-rules list (defaults to `task`). */
export async function navigateToList(page, moduleName = LIST_MODULE_NAME) {
  await navigateToUrl(page, `${MODULE_URL}/${moduleName}`)
}

/** Navigate to the custom-script automation list. */
export async function navigateToCustomScript(page) {
  await navigateToUrl(page, CUSTOM_SCRIPT_URL)
}

/**
 * Wait for a form-rules list surface to settle. Anchors on the page header
 * heading, which is present whether the list has data or shows the
 * "No Data Found" empty state. Accepts a string or a RegExp.
 */
export async function waitForListLoad(page, header) {
  const name = typeof header === 'string' ? { name: header, exact: true } : { name: header }
  await page.getByRole('heading', name).first().waitFor({ state: 'visible', timeout: 30000 })
  await page.waitForFunction(() => document.querySelectorAll('.ant-skeleton').length === 0, null, {
    timeout: 30000,
  })
  await page.waitForTimeout(500)
}

/**
 * Assert a list resolved to a real state rather than hanging. Data-independent:
 * the instance may or may not have rules, but exactly one of "rows" or the
 * empty state must be showing once the skeletons are gone.
 */
export async function expectListResolved(page) {
  // Polls: the table body can paint a beat after the skeletons clear, and an
  // instant read would see neither rows nor the empty state.
  await expect
    .poll(
      async () => {
        const rows = await page.locator('tbody tr').count()
        const empty = await page
          .getByText('No Data Found', { exact: false })
          .first()
          .isVisible()
          .catch(() => false)
        return rows > 0 !== empty
      },
      { timeout: 30000, message: 'list showed neither rows nor the empty state' }
    )
    .toBe(true)
}

/** Assert that an action produces no unexpected JavaScript errors. */
export async function assertNoJsErrors(page, fn) {
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  await fn()
  const unexpected = errors.filter((msg) => !KNOWN_ERRORS.some((known) => msg.includes(known)))
  expect(unexpected).toEqual([])
}
