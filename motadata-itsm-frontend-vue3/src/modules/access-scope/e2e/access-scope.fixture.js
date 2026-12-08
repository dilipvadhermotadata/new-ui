import { test as base, expect } from '@playwright/test'

/**
 * Shared fixtures for the Custom Scope Configuration module E2E tests.
 *
 * Custom Scope is an ADMIN module mounted under /admin:
 *   /admin/access-scope            → list  (per-module tabs: request | problem | change | release | asset | cmdb)
 *   /admin/access-scope/create     → create form
 *   /admin/access-scope/edit/:id   → edit form
 *
 * There is NO standalone detail/view route — the name link on the list opens the
 * EDIT form directly. So the suite covers List + Create + Edit only.
 *
 * The list is driven by a left-side MTab (module) and, for the `asset` module,
 * a secondary horizontal MTab (asset_hardware | asset_software | asset_non_it |
 * asset_consumable). The default module is the first license-available one,
 * normally `request`.
 *
 * List page-load API is parameterized by the selected module name:
 *   POST /{moduleName}/customscope/search/byqual   e.g. /request/customscope/search/byqual
 * Record-by-id (used by create-clone / edit) is:
 *   GET  /{moduleName}/customscope/{id}
 *
 * ⚠️ MCP-UNVALIDATED: the dev server was DOWN during selector discovery, so the
 *    DOM selectors and text below are derived from source (list.vue, create.vue,
 *    edit.vue, access-scope-configuration-form.vue, access-scope-api.js) — NOT a
 *    live browser snapshot. Re-run with `npm run dev` up to validate and tighten:
 *      - rendered header text ("Create Custom Scope" / "Edit Custom Scope")
 *      - the "Add Custom Scope" button label
 *      - the search input placeholder (t('search'))
 */
export const MODULE_URL = '/admin/access-scope'

/** Default module the suite drives — request is always license-available in test env. */
export const DEFAULT_MODULE = 'request'

/** List page-load API (POST) for the default module. Substring match. */
export const LIST_API = `/${DEFAULT_MODULE}/customscope/search/byqual`

/** Record-by-id API base (GET) — append `/${id}`. */
export const RECORD_API = `/${DEFAULT_MODULE}/customscope`

export const test = base.extend({
  customScopeListPage: async ({ page }, use) => {
    await navigateToList(page)
    await use(page)
  },
})

export { expect }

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
  'Failed to fetch',
]

/**
 * Wait for #app to render real content after a navigation.
 */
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

/** Navigate to the custom scope list. */
export async function navigateToList(page) {
  await page.goto(MODULE_URL)
  await page.waitForLoadState('domcontentloaded')
  await waitForApp(page)
}

/** Navigate to the custom scope create form. */
export async function navigateToCreate(page) {
  await page.goto(`${MODULE_URL}/create`)
  await page.waitForLoadState('domcontentloaded')
  await waitForApp(page)
}

/** Navigate to the custom scope edit form for a given id. */
export async function navigateToEdit(page, id) {
  await page.goto(`${MODULE_URL}/edit/${id}`)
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
  const unexpected = errors.filter((msg) => !KNOWN_ERRORS.some((known) => msg.includes(known)))
  expect(unexpected).toEqual([])
}

/**
 * Wait for the custom scope form (create or edit) to finish loading.
 * Both views mount AccessScopeConfigurationForm behind a FlotoContentLoader
 * skeleton; the form exposes #name-input once it is ready.
 */
export async function waitForFormLoad(page) {
  await page.locator('#name-input').first().waitFor({ state: 'visible', timeout: 15000 })
  await page
    .waitForFunction(
      () => {
        const skeletons = document.querySelectorAll('.ant-skeleton')
        return skeletons.length === 0
      },
      { timeout: 15000 }
    )
    .catch(() => {})
  await page.waitForTimeout(1000)
}

/**
 * Discover a real access scope record id from the list search API for the
 * default module. Returns the id as a string, or null when none exist.
 */
export async function discoverIdFromApi(page) {
  const responsePromise = page
    .waitForResponse(
      (resp) => resp.url().includes(LIST_API) && resp.request().method() === 'POST',
      { timeout: 20000 }
    )
    .catch(() => null)

  await navigateToList(page)
  const response = await responsePromise

  if (response && response.ok()) {
    try {
      const data = await response.json()
      const list = data.objectList || data.items || data.list || []
      if (list.length > 0) return String(list[0].id)
    } catch {
      /* JSON parse failed */
    }
  }

  // DOM fallback — first name link of shape /edit/<id>
  const link = page.locator(`a[href*="${MODULE_URL}/edit/"]`).first()
  if (await link.isVisible({ timeout: 3000 }).catch(() => false)) {
    const href = await link.getAttribute('href')
    const match = (href || '').match(/\/edit\/(\d+)/)
    if (match) return match[1]
  }

  return null
}
