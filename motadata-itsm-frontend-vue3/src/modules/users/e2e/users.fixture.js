import { test as base, expect } from '@playwright/test'

/**
 * Co-located E2E fixtures for the Users module (Dev-owned).
 *
 * Admin CRUD-List module — routes mount under /admin. `:userType` is a PATH
 * param (technician | requester), and main.vue gates on the `admin.users`
 * permission; missing permission → router.replace({ name: '404' }). The
 * navigable URLs:
 *   /admin/users/<type>            → views/list.vue   (FlotoCrudContainer + ListTable)
 *   /admin/users/<type>/create     → views/create.vue (UserForm)
 *   /admin/users/<type>/:id        → views/edit.vue   (UserForm — this IS the "detail"
 *                                    route; it renders the editable form, no read-only view)
 *
 * Page-load list API:  POST /<type>/user-management/search/byqual
 * Detail load API:     GET  /<type>/:id
 *
 * Feature-rich list: FlotoSearchBar (placeholder "Select field to search..."),
 * bulk actions (row checkbox → "Take Action" bar), export drawer / download /
 * import / column selector. Data state (captured live): technician = 1 row,
 * requester = 2 rows — both seeded.
 *
 * All selectors below were captured live via Playwright MCP against the running
 * dev server (localhost:3001) — they are NOT guesses.
 */
export const test = base.extend({
  usersPage: async ({ page }, use) => {
    await navigateToList(page)
    await use(page)
  },
})

export { expect }

/** Both user types the module supports. */
export const USER_TYPES = ['technician', 'requester']

/** Primary type used for create/edit/search deep tests. */
export const PRIMARY_TYPE = 'technician'

/** Base list path for a given user type. */
export const listUrl = (type = PRIMARY_TYPE) => `/admin/users/${type}`
/** Create-form path for a given user type. */
export const createUrl = (type = PRIMARY_TYPE) => `/admin/users/${type}/create`
/** Edit-form path (the `:id` route) for a given user type. */
export const editUrl = (id, type = PRIMARY_TYPE) => `/admin/users/${type}/${id}`
/** Page-load list API fragment (POST /<type>/user-management/search/byqual). */
export const listApi = (type = PRIMARY_TYPE) => `/${type}/user-management/search/byqual`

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

/** Navigate to the type-scoped users list and wait for content. */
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

/** "Add <Type>" entry — a FlotoLink as-button (exposed as button/link). */
export function addUserButton(page) {
  return page.locator('#add-user-btn').first()
}

/** FlotoSearchBar input (placeholder "Select field to search..."). */
export function searchBar(page) {
  return page.locator('#search-box input, input[placeholder="Select field to search..."]').first()
}

/** First user name link in the list (navigates to the edit route). */
export function firstUserLink(page) {
  return page.locator('a[href*="/admin/users/"]').first()
}

/** Row selection checkboxes (index 0 is the header select-all). */
export function rowCheckboxes(page) {
  return page.getByRole('checkbox')
}
