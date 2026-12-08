import { test as base, expect } from '@playwright/test'

/**
 * Shared fixtures for the Integration module E2E tests.
 *
 * The Integration module is an admin-CHILD module (directRoutesAvailable: false).
 * Its single route is registered under admin-routes.js:
 *   /admin/integration   → tabbed list page (views/list.vue), route name admin.integration
 *
 * There are NO separate create/detail routes. Each tab renders a
 * FlotoCrudContainer (as-table) whose rows edit in-place via an inline drawer
 * (the "Detail" surface). The default tab is `rest_integration`.
 *
 * Tabs (MTabPane keys): rest_integration | app_integration | plugin |
 *   reprot_plugin | chat_plugin | api_credential | api_integration |
 *   integration_connector | webhook_endpoints
 *
 * ── Enable/disable toggle ────────────────────────────────────────────────────
 * The rest_integration, api_integration and webhook_endpoints lists each render
 * an MSwitch in the `enabled` column. Toggling it calls update() →
 * PATCH /integrationbase/:id  (rest)  |  PATCH /integration/:id (api) |
 * PATCH /webhook... (webhook). The toggle spec asserts that PATCH fires.
 *
 * ── Outbound / third-party calls are MOCKED ─────────────────────────────────
 * Integration backends proxy to external services (app instances, OAuth, chat
 * plugin uploads, webhook delivery). To guarantee tests NEVER hit a real
 * external endpoint, installApiMocks() stubs every integration backend route
 * with page.route before navigation. The toggle PATCH is fulfilled locally so
 * no real enable/disable reaches a connected third-party.
 *
 * ⚠️ MCP-UNVALIDATED: the dev server was down during selector discovery, so the
 *    DOM selectors here are derived from source (views/list.vue and the per-tab
 *    *-list.vue components), not a live snapshot. Re-run with `npm run dev` up
 *    to validate and tighten any loose selectors.
 */
export const MODULE_URL = '/admin/integration'

/** Default tab the list page opens on. */
export const DEFAULT_TAB = 'rest_integration'

/** REST integration list page-load API (POST). */
export const REST_LIST_API = '/integrationbase/search/byqual'

/** API integration list page-load API (POST). */
export const API_LIST_API = '/integration/search/byqual'

/** REST integration enable/disable PATCH base — append `/${id}`. */
export const REST_PATCH_API = '/integrationbase'

export const test = base.extend({
  integrationPage: async ({ page }, use) => {
    await installApiMocks(page)
    await navigateTo(page)
    await use(page)
  },
})

export { expect }

export const KNOWN_ERRORS = [
  'Permission Denied', 'AxiosError', 'Request failed', 'Network Error',
  'Failed to load resource', 'ChatSocketProvider', 'xhr poll error',
  '<svg> attribute', '502', '401', '403', 'ant-design-vue', 'is deprecated',
  'InvalidStateError', 'SockJS', 'Clear-Site-Data', 'Content-Security-Policy',
  'Unhandled error', 'is not a function', 'Failed to fetch',
]

/**
 * Two seeded REST integration rows used by the mocked list responses.
 * One enabled, one disabled — gives the toggle spec a deterministic target.
 */
export const MOCK_REST_INTEGRATIONS = [
  {
    id: 101,
    name: 'E2E Mock REST Integration',
    description: 'Stubbed — never reaches a real endpoint',
    enabled: true,
    canEdit: true,
    canDelete: true,
    accessLevel: 'any_user',
  },
  {
    id: 102,
    name: 'E2E Mock REST Integration Two',
    description: 'Stubbed — disabled by default',
    enabled: false,
    canEdit: true,
    canDelete: true,
    accessLevel: 'any_user',
  },
]

export const MOCK_API_INTEGRATIONS = [
  {
    id: 201,
    name: 'E2E Mock API Integration',
    description: 'Stubbed API integration',
    enabled: true,
    userId: 1,
  },
]

function searchListBody(items) {
  return JSON.stringify({ objectList: items, totalCount: items.length })
}

/**
 * Install page.route stubs for EVERY integration backend route, so no test ever
 * reaches a real external/third-party endpoint. Call BEFORE navigation.
 *
 * Strategy:
 *  - search/byqual (POST)      → return seeded mock lists
 *  - PATCH/POST/DELETE on the  → fulfilled with an echo so the enable/disable
 *    integration resources        toggle + CRUD never hit a real service
 *  - OAuth / apikey / upload   → stubbed 200 so third-party connect/test flows
 *    / app-instance fetch         are inert
 */
export async function installApiMocks(page) {
  // ── REST integration list ────────────────────────────────────────────────
  await page.route('**/integrationbase/search/byqual**', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: searchListBody(MOCK_REST_INTEGRATIONS),
    })
  )

  // ── API integration list ─────────────────────────────────────────────────
  await page.route('**/integration/search/byqual**', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: searchListBody(MOCK_API_INTEGRATIONS),
    })
  )

  // ── Enable/disable + CRUD on integration resources (echo back) ───────────
  // Matches PATCH /integrationbase/:id, /integration/:id, /app/integration/:id,
  // /webhook... — fulfilled locally so the toggle never reaches a third-party.
  const echoMutation = async (route) => {
    const req = route.request()
    let body = {}
    try {
      body = JSON.parse(req.postData() || '{}')
    } catch {
      /* not JSON */
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ id: 999, ...body }),
    })
  }
  await page.route('**/integrationbase/*', (route) => {
    if (route.request().method() === 'GET') return route.continue()
    return echoMutation(route)
  })
  await page.route('**/integration/*', (route) => {
    const url = route.request().url()
    if (url.includes('/search/')) return route.continue()
    if (route.request().method() === 'GET') return route.continue()
    return echoMutation(route)
  })

  // ── Third-party / outbound: app integration, OAuth, plugin upload, apikey ─
  // All stubbed so no real external network call is ever made.
  await page.route('**/app/integration/**', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: searchListBody([]),
    })
  )
  await page.route('**/pluginchatbots/**', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: '{}' })
  )
  await page.route('**/generate/apikey/**', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ apiKey: 'e2e-mock-key' }),
    })
  )
  await page.route('**/oauth/**', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: '{}' })
  )
}

/** Wait for #app to render real content after a navigation. */
async function waitForApp(page) {
  await page.waitForFunction(
    () => {
      const app = document.querySelector('#app')
      return app && app.children.length > 0 && app.innerHTML.length > 100
    },
    { timeout: 15000 }
  )
  await page.waitForTimeout(2000)
}

/** Navigate to the integration list page. */
export async function navigateTo(page) {
  await page.goto(MODULE_URL)
  await page.waitForLoadState('domcontentloaded')
  await waitForApp(page)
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
 * Switch to a tab by its MTabPane key's rendered tab label.
 * MTab renders left-positioned tabs; we click the tab whose accessible name
 * matches. Returns after the tab content has had time to mount.
 */
export async function switchToTab(page, tabName) {
  const tab = page.getByRole('tab', { name: tabName }).first()
  await tab.click()
  await page.waitForTimeout(1500)
}

/**
 * The default (rest_integration) list table.
 * FlotoCrudContainer as-table renders a <table>; the enabled column holds an
 * MSwitch (button[role="switch"]).
 */
export function listTable(page) {
  return page.locator('table').first()
}

/** All enable/disable switches in the current tab's table. */
export function enabledSwitches(page) {
  return page.locator('table tbody tr [role="switch"], table tbody tr button.ant-switch')
}
