import { test as base, expect } from '@playwright/test'

/**
 * Shared fixtures for the Knowledge (Knowledge Base) module E2E tests.
 *
 * Shape: CRUD List (list + create + detail(read) + edit) with a FlotoSearchBar
 * and a left-hand folder selector.
 *
 * Route map:
 *   /knowledge            → KB list (folder selector + search + KBList/Analytics)
 *   /knowledge/create     → Create form (knowledge-form.vue)
 *   /knowledge/:id/read   → Detail / read page (read.vue)        ← note `/read` suffix
 *   /knowledge/:id/edit   → Edit form (edit.vue)                  ← note `/edit` suffix
 *
 * Page-load / detail APIs (code-derived from knowledge-api.js — dev server was
 * NOT running during scaffold, so all selectors/content below are MCP-UNVALIDATED
 * and must be confirmed against a live browser before treating failures as real):
 *   List search:   POST /knowledge/search/byqual
 *   List analytic: GET  /knowledge/analytic   (fired on default list load — no folder/search)
 *   Detail read:   GET  /knowledge/read/:id
 *
 * IMPORTANT behavioural nuance:
 *   The list page renders the <Analytics> component by default. The <KBList>
 *   table only mounts AFTER a folder is selected or a search criterion is active
 *   (see `showAnalytics` in views/list.vue). Table/row tests are skip-guarded.
 */
export const test = base.extend({
  knowledgePage: async ({ page }, use) => {
    await page.goto('/knowledge')
    await page.waitForLoadState('domcontentloaded')
    await use(page)
  },
})

export { expect }

/** Base URL for Knowledge routes */
export const MODULE_URL = '/knowledge'

/** Page-load / detail API fragments (matched against request URLs) */
export const LIST_API = 'knowledge/search/byqual'
export const ANALYTIC_API = 'knowledge/analytic'
export const DETAIL_API = 'knowledge/read/' // GET /knowledge/read/:id

/**
 * Exact content used in toContainText / role assertions.
 * MCP-UNVALIDATED — derived from i18n keys + route meta titles in
 * knowledge-routes.js. Confirm against a live browser; the route meta titles
 * ('Knowledge', 'Create Knowledge', 'Edit Knowledge') strongly imply these.
 */
export const PAGE_HEADER = 'Knowledge' // FlotoPageHeader :title="t('knowledge')"
export const CREATE_HEADER = 'Create Knowledge' // t('create_knowledge')
export const EDIT_HEADER = 'Edit Knowledge' // t('edit_knowledge')
export const CREATE_BTN_LABEL = 'Create' // list #create-btn → t('create')
export const SUBMIT_BTN_LABEL = 'Save As Draft' // create #save-as-draft-update-draft-btn → t('save_as_draft')
export const CANCEL_BTN_LABEL = 'Cancel' // #cancel-btn → t('cancel')
export const TITLE_PLACEHOLDER = 'Title' // #title-input → t('title')
/** FlotoSearchBar default placeholder — confirmed in the sibling ai-knowledge module. */
export const SEARCH_PLACEHOLDER = 'Select field to search...'

/** Stable element ids / selectors taken from the component source. */
export const CREATE_BTN_ID = '#create-btn'
export const SUBMIT_BTN_ID = '#save-as-draft-update-draft-btn'
export const CANCEL_BTN_ID = '#cancel-btn'
export const TITLE_INPUT_ID = '#title-input'
export const FOLDER_PICKER_ID = '#folder-picker'
export const CONTENT_INPUT_ID = '#content-input'
export const KB_DISPLAY_SELECTOR = '#kb-display'
export const RESOURCE_PILL_SELECTOR = '.resource-name-pill'

/**
 * Known errors that are expected and can be safely ignored.
 * Copied from the shared ticket / ai-knowledge fixtures — same dev-server noise.
 */
export const KNOWN_ERRORS = [
  'Permission Denied', 'AxiosError', 'Request failed', 'Network Error',
  'Failed to load resource', 'ChatSocketProvider', 'xhr poll error',
  '<svg> attribute', '502', '401', '403', '404',
  'ant-design-vue', 'is deprecated',
  'InvalidStateError',
  'SockJS',
  'Clear-Site-Data',
  'Content-Security-Policy',
  'Unhandled error',
  'is not a function',
  'Failed to fetch',
  'WebSocket connection to',
  'handshake-token',
  'Could not find one or more icon', // dev-only FontAwesome icon-set warnings
]

/**
 * Assert that a page action produces no unexpected JavaScript errors.
 */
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
 * Navigate to a knowledge route and wait for #app to have real content.
 * @param {import('@playwright/test').Page} page
 * @param {string} [subPath] - e.g. 'create', '123/read', '123/edit', or '' for the list
 */
export async function navigateTo(page, subPath) {
  const url = subPath ? `${MODULE_URL}/${subPath}` : MODULE_URL
  await page.goto(url, { timeout: 45000 })
  await page.waitForLoadState('domcontentloaded')
  await page.waitForFunction(
    () => {
      const app = document.querySelector('#app')
      return app && app.children.length > 0 && app.innerHTML.length > 100
    },
    { timeout: 20000 }
  )
  await page.waitForTimeout(2000)
}

/**
 * Navigate to the list page and wait for a stable landmark to mount.
 * The list is gated by main.vue's onMounted (setCurrentModule + initUserGroups +
 * initTechnicians + CXO 404 check), so under parallel load this can take 10-15s.
 */
export async function navigateToList(page) {
  await navigateTo(page)
  const pageHeader = page.locator('.floto-page-header, [class*="page-header"]').first()
  const searchBar = page.locator(`input[placeholder="${SEARCH_PLACEHOLDER}"]`).first()
  await Promise.race([
    pageHeader.waitFor({ state: 'visible', timeout: 20000 }),
    searchBar.waitFor({ state: 'visible', timeout: 20000 }),
  ]).catch(() => {})
  await page.waitForTimeout(500)
}

/**
 * Wait for the create/edit form to load. The knowledge form's submit button is
 * `#save-as-draft-update-draft-btn` and cancel is `#cancel-btn`.
 */
export async function waitForFormLoad(page) {
  const submitBtn = page.locator(SUBMIT_BTN_ID)
  const cancelBtn = page.locator(CANCEL_BTN_ID)
  await Promise.race([
    submitBtn.waitFor({ state: 'visible', timeout: 15000 }),
    cancelBtn.waitFor({ state: 'visible', timeout: 15000 }),
  ]).catch(() => {})
  await page.waitForTimeout(1500)
}

/**
 * Wait for the detail (read) page to render.
 * The read page has NO generic status button — it renders a `.resource-name-pill`
 * (the KB display id) and a `#kb-display` content block. On an API error read.vue
 * does `router.replace({ name: '404' })`, so we also race a 404/error landmark.
 * Returns true if the real record UI loaded, false on an error/404 state.
 */
export async function waitForDetailLoad(page) {
  const pill = page.locator(RESOURCE_PILL_SELECTOR).first()
  const kbDisplay = page.locator(KB_DISPLAY_SELECTOR).first()
  const errorHeading = page
    .getByRole('heading', { name: /Error|Not Found|404/i })
    .first()
  await Promise.race([
    pill.waitFor({ state: 'visible', timeout: 15000 }),
    kbDisplay.waitFor({ state: 'visible', timeout: 15000 }),
    errorHeading.waitFor({ state: 'visible', timeout: 15000 }),
  ]).catch(() => {})
  await page.waitForTimeout(1000)
  const hasError = await errorHeading.isVisible().catch(() => false)
  const onErrorRoute = /\/404|\/not-found/i.test(page.url())
  return !hasError && !onErrorRoute
}

/**
 * Discover a real knowledge article id.
 *
 * The default list view shows the <Analytics> ("Most Read") panel rather than the
 * KBList table, so we discover an id from whichever signal is available:
 *   1. the analytic GET response (most-read articles), or
 *   2. the search/byqual POST response (if a folder/search is active), or
 *   3. a `/knowledge/:id/read` link in the rendered DOM.
 * @returns {Promise<string|null>}
 */
export async function discoverIdFromApi(page) {
  const analyticPromise = page
    .waitForResponse(
      (resp) =>
        resp.url().includes(ANALYTIC_API) && resp.request().method() === 'GET',
      { timeout: 20000 }
    )
    .catch(() => null)
  const searchPromise = page
    .waitForResponse(
      (resp) =>
        resp.url().includes(LIST_API) && resp.request().method() === 'POST',
      { timeout: 20000 }
    )
    .catch(() => null)

  await navigateToList(page)

  for (const resp of await Promise.all([analyticPromise, searchPromise])) {
    if (resp && resp.ok()) {
      try {
        const data = await resp.json()
        const list =
          data.objectList || data.items || data.list || data.result || []
        if (Array.isArray(list) && list.length > 0 && list[0].id !== undefined) {
          return String(list[0].id)
        }
      } catch {
        /* JSON parse failed — try next signal */
      }
    }
  }

  // DOM fallback: any read-route link exposes the id.
  const readLink = page.locator('a[href*="/knowledge/"]').first()
  if (await readLink.isVisible({ timeout: 3000 }).catch(() => false)) {
    const href = (await readLink.getAttribute('href')) || ''
    const match = href.match(/\/knowledge\/(\d+)\/read/)
    if (match) return match[1]
  }
  return null
}
