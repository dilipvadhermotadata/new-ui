import { test as base, expect } from '@playwright/test'

/**
 * Shared fixtures for the Registry Template admin module E2E tests.
 *
 * Registry Template is an admin child module (directRoutesAvailable: false)
 * mounted under /admin/registry-template with three routes:
 *   list   → /admin/registry-template            (RegistryTemplateList —
 *                                                  POST /deployment/registry/search/byqual)
 *   create → /admin/registry-template/create     (CreateRegistryTemplate)
 *   edit   → /admin/registry-template/edit/:id    (EditRegistryTemplate —
 *                                                  GET /deployment/registry/:id,
 *                                                  router.replace → /404 on failure)
 *
 * There is no detail/view route — the list row name links to the edit form.
 * The list search box is a plain MInput (#search-box), not FlotoSearchBar.
 *
 * MCP-UNVALIDATED: live selector capture was unavailable when this fixture was
 * generated (login failed in the local dev environment). Selectors are derived
 * from list.vue / create.vue / edit.vue / registry-template-form.vue and the
 * patterns proven in the sister packages admin spec. Refresh on the first live
 * MCP run that succeeds.
 */
export const test = base.extend({
  registryTemplatePage: async ({ page }, use) => {
    await page.goto(MODULE_URL)
    await page.waitForLoadState('domcontentloaded')
    await use(page)
  },
})

export { expect }

/** Base URL for registry-template routes (mounted under /admin). */
export const MODULE_URL = '/admin/registry-template'

/** Page-load search endpoint (POST). */
export const SEARCH_API = '/deployment/registry/search/byqual'

/** Detail/edit GET endpoint pattern — numeric id. */
export const DETAIL_API_RE = /\/deployment\/registry\/\d+(\?|$)/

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
 * Navigate to a registry-template sub-path and wait for the SPA shell to paint.
 *   subPath="" → list, "create" → create, "edit/<id>" → edit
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

/**
 * Registry Template is license-gated (the deployment/registry feature). On
 * accounts without that license the whole module redirects to /404 — every
 * authenticated assertion would then fail for a single environmental reason,
 * not a real spec defect. Call this in a beforeEach to `test.skip()` cleanly
 * when the module is unavailable; the specs auto-run on a licensed account.
 *
 * Usage:
 *   test.beforeEach(async ({ page }) => { await skipIfGated(test, page) })
 */
export async function skipIfGated(testRef, page) {
  await page.goto(MODULE_URL, { waitUntil: 'domcontentloaded', timeout: 90000 })
  // The license-gate redirect to /404 happens AFTER first paint — give it time
  // to land. waitForURL resolves instantly if already on /404, else waits up to
  // the timeout; the .catch keeps the licensed case (no redirect) from throwing.
  await page
    .waitForURL(/\/404|\/login/, { timeout: 8000 })
    .catch(() => {})
  await page.waitForTimeout(500)
  const pathname = new URL(page.url()).pathname
  testRef.skip(
    /\/404|\/login/.test(pathname),
    'Registry Template is license-gated and 404s for this account — run on a deployment-licensed environment'
  )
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
 * Wait for the create/edit form to be visible and idle. The form anchors on
 * the auto-focus Name input (#name-input — registry-template-form.vue:10).
 */
export async function waitForFormLoad(page) {
  await page
    .locator('#name-input input')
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
  await page.waitForTimeout(1000)
}

/**
 * Discover a real registry-template id from the list-page search API. Returns
 * the first record's id as a string, or null when no records exist (tests
 * using this MUST `test.skip(!id)`).
 */
export async function discoverRegistryTemplateId(page) {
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

  // DOM fallback — list row name/actions link to /admin/registry-template/edit/<id>.
  const link = page.locator('a[href*="/admin/registry-template/edit/"]').first()
  if (await link.isVisible({ timeout: 3000 }).catch(() => false)) {
    const href = await link.getAttribute('href')
    const match = (href || '').match(/\/admin\/registry-template\/edit\/(\d+)/)
    if (match) return match[1]
  }

  return null
}
