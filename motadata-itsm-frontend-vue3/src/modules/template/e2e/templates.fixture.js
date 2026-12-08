import { test as base, expect } from '@playwright/test'

/**
 * Co-located E2E fixtures for the Template module (Dev-owned).
 *
 * Admin CRUD-List module — routes mount under /admin (admin-routes.js spreads
 * the templates routes). Every route REQUIRES a `?type=<module>` query param
 * (request|problem|change|release); a missing/invalid type triggers the route
 * `beforeEnter` guard + the list view's permission checks → router.replace
 * ({ name: '404' }). So the only navigable URLs are:
 *   /admin/templates?type=request            → views/list.vue   (FlotoCrudContainer)
 *   /admin/templates/create?type=request     → views/create.vue (TemplateForm)
 *   /admin/templates/:id?type=request        → views/edit.vue   (TemplateForm — this
 *                                              IS the "detail" route; it renders the
 *                                              editable form, there is no read-only view)
 *
 * Page-load list API:  POST /<type>/template/search/byqual
 * Detail load API:     GET  /<type>/template/:id
 *
 * All selectors below were captured live via Playwright MCP against the running
 * dev server (localhost:3001) — they are NOT guesses.
 */
export const test = base.extend({
  templatesPage: async ({ page }, use) => {
    await navigateToList(page)
    await use(page)
  },
})

export { expect }

/** Every type the module supports. The suite exercises all four. */
export const TYPES = ['request', 'problem', 'change', 'release']

/** Primary type — has seeded data (6 rows) and the broadest field set. */
export const PRIMARY_TYPE = 'request'

/** Base list path for a given type. */
export const listUrl = (type = PRIMARY_TYPE) => `/admin/templates?type=${type}`
/** Create-form path for a given type. */
export const createUrl = (type = PRIMARY_TYPE) => `/admin/templates/create?type=${type}`
/** Edit-form path (the `:id` route) for a given type. */
export const editUrl = (id, type = PRIMARY_TYPE) => `/admin/templates/${id}?type=${type}`
/** Page-load list API fragment (POST /<type>/template/search/byqual). */
export const listApi = (type = PRIMARY_TYPE) => `/${type}/template/search/byqual`

export const KNOWN_ERRORS = [
  'Permission Denied', 'AxiosError', 'Request failed', 'Network Error',
  'Failed to load resource', 'ChatSocketProvider', 'xhr poll error',
  '<svg> attribute', '502', '401', '403', 'ant-design-vue', 'is deprecated',
  'InvalidStateError', 'SockJS', 'Clear-Site-Data', 'Content-Security-Policy',
  'Unhandled error', 'is not a function', 'Failed to fetch',
]

/** Wait for the Vue app to mount and paint real content. */
async function waitForApp(page) {
  await page.waitForLoadState('domcontentloaded')
  await page.waitForFunction(
    () => {
      const app = document.querySelector('#app')
      return app && app.children.length > 0 && app.innerHTML.length > 100
    },
    { timeout: 15000 }
  )
  await page.waitForTimeout(2000)
}

/** Navigate to the type-scoped templates list and wait for content. */
export async function navigateToList(page, type = PRIMARY_TYPE) {
  await page.goto(listUrl(type))
  await waitForApp(page)
}

/** Navigate to the type-scoped create form and wait for content. */
export async function navigateToCreate(page, type = PRIMARY_TYPE) {
  await page.goto(createUrl(type))
  await waitForApp(page)
}

/** Navigate to the type-scoped edit form (`:id` route) and wait for content. */
export async function navigateToEdit(page, id, type = PRIMARY_TYPE) {
  await page.goto(editUrl(id, type))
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
 * "Create Template" entry — a FlotoLink as-button (exposed as button/link).
 * Match across both roles by accessible text.
 */
export function createTemplateButton(page) {
  return page.locator(':is(a,button)', { hasText: /create template/i }).first()
}

/** Module switcher tabs (Request / Problem / Change / Release). */
export function moduleTabs(page) {
  return page.locator('.ant-tabs-tab')
}

/** First template name link in the list (navigates to the edit route). */
export function firstTemplateLink(page) {
  return page.locator('td.resource-link a, a[href*="/admin/templates/"]').first()
}
