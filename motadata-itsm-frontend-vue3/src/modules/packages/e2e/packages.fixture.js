import { test as base, expect } from '@playwright/test'

/**
 * Shared fixtures for the Packages admin module E2E tests.
 *
 * Packages is an admin child module mounted at /admin/packages with three
 * routes: list (`/admin/packages`), create (`/admin/packages/create`) and
 * edit/detail (`/admin/packages/:id`). The list page calls
 * `POST /api/deployment/packages/search/byqual` on load; the edit page calls
 * `GET /api/deployment/packages/:id` and replaces to /404 on failure.
 */
export const test = base.extend({
  packagesPage: async ({ page }, use) => {
    await page.goto(MODULE_URL)
    await page.waitForLoadState('domcontentloaded')
    await use(page)
  },
})

export { expect }

/** Base URL for packages routes (mounted under /admin). */
export const MODULE_URL = '/admin/packages'

/** API base path for packages CRUD/search. */
export const PACKAGES_API = '/deployment/packages'

/** Page-load search endpoint (POST). */
export const PACKAGES_SEARCH_API = '/deployment/packages/search/byqual'

/**
 * Known errors that are expected and can be safely ignored.
 * Same standard list used by the ticket fixture, kept in sync.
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
 * Navigate to a packages sub-path and wait for the SPA shell to paint.
 * subPath="" → list, "create" → create, "<id>" → edit/detail.
 */
export async function navigateTo(page, subPath) {
  const url = subPath ? `${MODULE_URL}/${subPath}` : MODULE_URL
  // STRONG: explicit `waitUntil: 'domcontentloaded'`. Default is 'load' which
  // can hang for ~30s on this SPA while late background resources finish.
  await page.goto(url, { waitUntil: 'domcontentloaded' })
  // NOTE: waitForFunction signature is `(fn, arg, options)`. Passing options as
  // the 2nd positional makes Playwright treat them as the function's argument
  // and silently fall back to the default ~10s timeout — which has bitten this
  // fixture on slow loads. Always pass `null` as `arg` and options as the 3rd.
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

/** Convenience helper: navigate to list root. */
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
 * Wait for the create/edit packages form to be visible and idle.
 * The form is rendered with the AntD vertical layout — there is no dedicated
 * `*-form-container` class, so we anchor on the Name input which is the first
 * required field.
 */
export async function waitForFormLoad(page) {
  await page
    .locator('input[placeholder="Name"]')
    .first()
    .waitFor({ state: 'visible', timeout: 15000 })
  // Pass `null` as the 2nd positional (function `arg`) so the 3rd arg is
  // recognised as options — see the note on navigateTo for why this matters.
  await page.waitForFunction(
    () => {
      const skeletons = document.querySelectorAll('.ant-skeleton')
      const loaders = document.querySelectorAll('[class*="loading"]')
      return skeletons.length === 0 && loaders.length === 0
    },
    null,
    { timeout: 15000 }
  )
  await page.waitForTimeout(1500)
}

/**
 * Discover a real package ID from the list-page search API.
 * Returns the first record's id as a string, or null when no records exist
 * (the test environment may be empty — tests using this MUST `test.skip(!id)`).
 */
export async function discoverPackageId(page) {
  const responsePromise = page
    .waitForResponse(
      (resp) =>
        resp.url().includes(PACKAGES_SEARCH_API) &&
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
      /* JSON parse failed — fall through */
    }
  }

  // DOM fallback — list-page rows expose edit links of the form /admin/packages/<id>
  const link = page.locator('a[href*="/admin/packages/"]').first()
  if (await link.isVisible({ timeout: 3000 }).catch(() => false)) {
    const href = await link.getAttribute('href')
    const match = (href || '').match(/\/admin\/packages\/(\d+)/)
    if (match) return match[1]
  }

  return null
}
