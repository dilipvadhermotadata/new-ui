import { test as base, expect } from '@playwright/test'

/**
 * Co-located E2E fixtures for the User Groups module (Dev-owned).
 *
 * Admin CRUD-List module — routes mount under /admin. `:groupType` is a PATH
 * param (technician | requester), and main.vue gates on the `admin.users` +
 * `admin.user.users_groups` permissions and validates the groupType; an invalid
 * type / missing permission → router.replace({ name: '404' }). The navigable URLs:
 *   /admin/user-groups/<type>            → views/list.vue   (FlotoCrudContainer)
 *   /admin/user-groups/<type>/create     → views/create.vue (UserGroupForm)
 *   /admin/user-groups/<type>/:id        → views/edit.vue   (UserGroupForm — this IS
 *                                          the "detail" route; it renders the editable
 *                                          form, there is no read-only view)
 *
 * Page-load list API:  POST /<type>/group/search/byqual
 * Detail load API:     GET  /<type>/group/:id
 *
 * Data state (captured live): technician = 8 seeded rows · requester = 0 rows.
 * The technician form renders immediately; the requester form additionally waits
 * on a support-data call — so deep form tests target the technician type.
 *
 * All selectors below were captured live via Playwright MCP against the running
 * dev server (localhost:3001) — they are NOT guesses.
 */
export const test = base.extend({
  userGroupsPage: async ({ page }, use) => {
    await navigateToList(page)
    await use(page)
  },
})

export { expect }

/** Both group types the module supports. */
export const GROUP_TYPES = ['technician', 'requester']

/** Primary type — seeded (8 rows) and renders the form without a support-data wait. */
export const PRIMARY_TYPE = 'technician'

/** Base list path for a given group type. */
export const listUrl = (type = PRIMARY_TYPE) => `/admin/user-groups/${type}`
/** Create-form path for a given group type. */
export const createUrl = (type = PRIMARY_TYPE) => `/admin/user-groups/${type}/create`
/** Edit-form path (the `:id` route) for a given group type. */
export const editUrl = (id, type = PRIMARY_TYPE) => `/admin/user-groups/${type}/${id}`
/** Page-load list API fragment (POST /<type>/group/search/byqual). */
export const listApi = (type = PRIMARY_TYPE) => `/${type}/group/search/byqual`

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

/** Navigate to the type-scoped user-groups list and wait for content. */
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

/** Title-cased label for a group type ("technician" → "Technician"). */
export const typeLabel = (type) => type.charAt(0).toUpperCase() + type.slice(1)

/**
 * "Create <Type> Group" entry — a FlotoLink as-button (exposed as button/link).
 * Match across both roles by accessible text.
 */
export function createGroupButton(page) {
  return page.locator(':is(a,button)', { hasText: /create .* group/i }).first()
}

/** First group name link in the list (navigates to the edit route). */
export function firstGroupLink(page) {
  return page.locator('td.resource-link a, a[href*="/admin/user-groups/"]').first()
}
