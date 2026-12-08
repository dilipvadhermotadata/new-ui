import { test as base, expect } from '@playwright/test'

/**
 * Shared fixtures for the Computer (Endpoint) module E2E tests.
 *
 * Computer is a read-only CRUD-list module whose URL embeds a `:configType`
 * path parameter:
 *   list   → /computer/:configType        (ComputerListPage —
 *                                           POST /endpoint/search/byqual)
 *   detail → /computer/:configType/:id      (ComputerView — GET /computer/:id)
 *
 * Valid configType values come from src/constants/index.js:
 *   - patch_computers
 *   - packages_computers
 * Tests pin patch_computers as the canonical configType.
 *
 * There is no create or edit flow — endpoints are discovered by agents, not
 * created by users. The list row NAME link navigates to the detail route; the
 * full-row @select-item handler targets a non-existent `agent.view` route (a
 * latent bug — see the QA stub in computer-list.spec.js), so navigation tests
 * use the name link, never the full-row click.
 *
 * NOTE: views/main.vue guards the module — it redirects to `upgrade-plan` when
 * the tenant lacks both PATCH and DEPLOYMENT licenses, and to `404` when the
 * module is not in the user's allowed modules. Smoke tolerates both via
 * content-length assertions.
 *
 * MCP-UNVALIDATED: live selector capture was unavailable when this fixture was
 * generated (login failed in the local dev environment). Selectors are derived
 * from list.vue / view.vue / detail.vue and patterns proven in the sister
 * patch / remote-deployment specs. Refresh on the first live MCP run.
 */
export const test = base.extend({
  computerPage: async ({ page }, use) => {
    await page.goto(MODULE_URL)
    await page.waitForLoadState('domcontentloaded')
    await use(page)
  },
})

export { expect }

/** Canonical configType for tests. */
export const CONFIG_TYPE = 'patch_computers'

/** Base URL for the canonical configType (list page). */
export const MODULE_URL = `/computer/${CONFIG_TYPE}`

/** Page-load search endpoint (POST). */
export const SEARCH_API = '/endpoint/search/byqual'

/** Detail GET endpoint pattern — GET /computer/:id. */
export const DETAIL_API_RE = /\/computer\/\d+(\?|$)/

/**
 * Known errors that are expected and can be safely ignored — same standard
 * list used by the patch / packages / ticket fixtures, kept in sync.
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

/**
 * Navigate to a computer sub-path (under the canonical configType) and wait
 * for the SPA shell to paint.
 *   subPath="" → list, "<id>" → detail
 */
export async function navigateTo(page, subPath) {
  const url = subPath ? `${MODULE_URL}/${subPath}` : MODULE_URL
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 90000 })
  // waitForFunction signature is `(fn, arg, options)`. Pass `null` as the 2nd
  // positional so the 3rd is honoured as options.
  await page.waitForFunction(
    () => {
      const app = document.querySelector('#app')
      return app && app.children.length > 0 && app.innerHTML.length > 100
    },
    null,
    { timeout: 30000 }
  )
  await page.waitForTimeout(2000)
}

export async function navigateToList(page) {
  await navigateTo(page)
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

/**
 * Discover a real computer id from the list-page search API. Returns the first
 * record's id as a string, or null when no records exist (tests using this
 * MUST `test.skip(!id)`).
 */
export async function discoverComputerId(page) {
  const responsePromise = page
    .waitForResponse(
      (resp) =>
        resp.url().includes(SEARCH_API) &&
        resp.request().method() === 'POST',
      { timeout: 20000 }
    )
    .catch(() => null)

  await navigateTo(page)
  const response = await responsePromise

  if (response && response.ok()) {
    try {
      const data = await response.json()
      const list = data.objectList || data.items || data.list || []
      if (list.length > 0) return String(list[0].id)
    } catch {
      // JSON parse failed — fall through to DOM fallback
    }
  }

  // DOM fallback — the row name link points at /computer/<configType>/<id>.
  const link = page.locator(`a[href*="/computer/${CONFIG_TYPE}/"]`).first()
  if (await link.isVisible({ timeout: 3000 }).catch(() => false)) {
    const href = await link.getAttribute('href')
    const match = (href || '').match(
      new RegExp(`/computer/${CONFIG_TYPE}/(\\d+)`)
    )
    if (match) return match[1]
  }

  return null
}
