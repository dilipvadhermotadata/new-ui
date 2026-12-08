import { test as base, expect } from '@playwright/test'

/**
 * Shared fixtures for the Patch module E2E tests.
 *
 * Patch is a CRUD-list module mounted at /patch with five routes:
 *   list      → /patch                              (PatchListPage)
 *   create    → /patch/create                       (ManualPatchCreate)
 *   sub-list  → /patch/auto-patch-test              (AutoPatchTestList)
 *   sub-list  → /patch/automatic-patch-deployment   (AutomaticPatchDeploymentList)
 *   detail    → /patch/:id                          (PatchView)
 *
 * The list page calls POST /patch/search/byqual on load and the detail page
 * calls GET /patch/:id on mount; the detail view replaces to the list when
 * the record cannot be loaded.
 */
export const test = base.extend({
  patchPage: async ({ page }, use) => {
    await page.goto(MODULE_URL)
    await page.waitForLoadState('domcontentloaded')
    await use(page)
  },
})

export { expect }

export const MODULE_URL = '/patch'

export const PATCH_SEARCH_API = '/patch/search/byqual'
export const PATCH_DETAIL_API_RE = /\/patch\/\d+(\?|$)/
export const AUTO_PATCH_TEST_LIST_URL = '/patch/auto-patch-test'
export const AUTO_PATCH_DEPLOYMENT_LIST_URL = '/patch/automatic-patch-deployment'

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
 * Navigate to a patch sub-path and wait for the SPA shell to paint.
 *   subPath="" → /patch, "create" → /patch/create, "<id>" → /patch/<id>
 */
export async function navigateTo(page, subPath) {
  const url = subPath ? `${MODULE_URL}/${subPath}` : MODULE_URL
  // Patch is a heavy module — first Vite compile on the dev server can take
  // 45s+. Pin a generous nav timeout so a slow cold-start doesn't get charged
  // to the test as a false failure.
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 90000 })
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
 * Wait for the manual-patch create form. The form anchors on the auto-focus
 * title input (#title-input — see manual-patch-form.vue:11).
 */
export async function waitForCreateFormLoad(page) {
  await page.locator('#title-input input').waitFor({ state: 'visible', timeout: 15000 })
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
 * Discover a real patch ID from the list-page search API. Returns the first
 * record's id as a string, or null when no patches exist.
 */
export async function discoverPatchId(page) {
  const responsePromise = page
    .waitForResponse(
      (resp) =>
        resp.url().includes(PATCH_SEARCH_API) &&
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
      // JSON parse failed — fall through
    }
  }

  // DOM fallback — any link whose href encodes /patch/<id>.
  const link = page.locator('a[href*="/patch/"]').first()
  if (await link.isVisible({ timeout: 3000 }).catch(() => false)) {
    const href = await link.getAttribute('href')
    const match = (href || '').match(/\/patch\/(\d+)/)
    if (match) return match[1]
  }

  return null
}
