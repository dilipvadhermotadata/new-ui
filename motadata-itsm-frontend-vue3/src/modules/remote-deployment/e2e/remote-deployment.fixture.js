import { test as base, expect } from '@playwright/test'

/**
 * Shared fixtures for the Remote Deployment module E2E tests.
 *
 * Remote Deployment is a CRUD-list module whose URL embeds a `:configType`
 * path parameter — every page needs a configType segment in the URL:
 *   list      → /remote-deployment/:configType
 *   create    → /remote-deployment/:configType/create
 *   edit      → /remote-deployment/:configType/edit/:id
 *   detail    → /remote-deployment/:configType/:id
 *
 * Valid configType values come from src/constants/index.js:
 *   - patch_remote_deployment
 *   - packages_remote_deployment
 *   - registry_remote_deployment
 * Tests pin patch_remote_deployment as the canonical configType because it is
 * the most likely to have seed data in dev/QA environments.
 *
 * Page-load API: POST /remotedeployment/search/byqual?configType=patch
 * Detail API:    GET  /remotedeployment/:id?configType=patch
 *
 * MCP-UNVALIDATED: live selector capture was unavailable when this fixture
 * was generated (login failed in the local dev environment). Selectors and
 * placeholders are derived from list.vue, create.vue, view.vue and patterns
 * proven to work in the sister patch / packages specs. Refresh on the first
 * live MCP run that succeeds.
 */
export const test = base.extend({
  remoteDeploymentPage: async ({ page }, use) => {
    await page.goto(MODULE_URL)
    await page.waitForLoadState('domcontentloaded')
    await use(page)
  },
})

export { expect }

/** Canonical configType for tests — most likely to have seed data. */
export const CONFIG_TYPE = 'patch_remote_deployment'

/** Base URL for the canonical configType (list page). */
export const MODULE_URL = `/remote-deployment/${CONFIG_TYPE}`

/** All three configTypes — used by smoke-per-variant tests. */
export const CONFIG_TYPES = [
  'patch_remote_deployment',
  'packages_remote_deployment',
  'registry_remote_deployment',
]

/** Page-load search endpoint (POST). configType is sent as a query param. */
export const SEARCH_API = '/remotedeployment/search/byqual'

/** Detail GET endpoint pattern — numeric id. */
export const DETAIL_API_RE = /\/remotedeployment\/\d+(\?|$)/

/**
 * Known errors that are expected and can be safely ignored — same standard
 * list used by the packages / patch / ticket fixtures, kept in sync.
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
 * Navigate to a remote-deployment sub-path (under the canonical configType)
 * and wait for the SPA shell to paint.
 *   subPath="" → list, "create" → create, "edit/<id>" → edit, "<id>" → detail
 */
export async function navigateTo(page, subPath) {
  const url = subPath ? `${MODULE_URL}/${subPath}` : MODULE_URL
  // Remote-deployment shares the heavy patch-side bundle — first Vite compile
  // can take 45s+. Pin a generous nav timeout so a slow cold-start does not
  // get charged to the test as a false failure.
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 90000 })
  // waitForFunction signature is `(fn, arg, options)`. Pass `null` as the 2nd
  // positional so options are honoured — passing options 2nd silently falls
  // back to the ~10s default and has bitten sister fixtures.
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

/** Navigate to the list page for an arbitrary configType. */
export async function navigateToConfigType(page, configType) {
  await page.goto(`/remote-deployment/${configType}`, {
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
  await page.waitForTimeout(2000)
}

/** Convenience helper: navigate to canonical list root. */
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
 * Wait for the create form to be visible and idle.
 * The form is the RemoteDeploymentForm component rendered inside a
 * FlotoContentLoader skeleton. The Publish button (#publish-btn — see
 * create.vue:25) is the most reliable anchor: it lives outside the loader
 * so it is always present, and we wait until skeletons disappear.
 */
export async function waitForFormLoad(page) {
  await page
    .locator('#publish-btn')
    .first()
    .waitFor({ state: 'visible', timeout: 15000 })
  await page.waitForFunction(
    () => {
      const skeletons = document.querySelectorAll('.ant-skeleton')
      const loaders = document.querySelectorAll('.floto-content-loader[class*="loading"]')
      return skeletons.length === 0 && loaders.length === 0
    },
    null,
    { timeout: 15000 }
  )
  await page.waitForTimeout(1500)
}

/**
 * Discover a real remote-deployment ID from the list-page search API.
 * Returns the first record's id as a string, or null when no records exist
 * (the test environment may be empty — tests using this MUST `test.skip(!id)`).
 */
export async function discoverRemoteDeploymentId(page) {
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

  // DOM fallback — list rows expose links of the form
  // /remote-deployment/<configType>/<id>.
  const link = page
    .locator(`a[href*="/remote-deployment/${CONFIG_TYPE}/"]`)
    .first()
  if (await link.isVisible({ timeout: 3000 }).catch(() => false)) {
    const href = await link.getAttribute('href')
    const match = (href || '').match(
      new RegExp(`/remote-deployment/${CONFIG_TYPE}/(\\d+)`)
    )
    if (match) return match[1]
  }

  return null
}
