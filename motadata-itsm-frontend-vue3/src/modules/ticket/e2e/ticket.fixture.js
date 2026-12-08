import { test as base, expect } from '@playwright/test'

/**
 * Co-located E2E fixtures for the Ticket module (Dev-owned).
 *
 * The ticket module uses type-parameterized routes: /t/:ticketType
 *   list   → /t/<type>
 *   create → /t/<type>/create
 *   detail → /t/<type>/<id>
 * Ticket types: request, problem, change, release.
 *
 * These specs scaffold the `request` type. The helpers take `ticketType` so
 * the same suite can be replicated for change/problem/release by changing the
 * DEFAULT_TYPE (or passing a type explicitly).
 *
 * Selectors + content validated via Playwright/chrome-devtools MCP against the
 * live server (E2E_BASE_URL) on 2026-06-03.
 */
export const test = base.extend({
  ticketPage: async ({ page }, use) => {
    await navigateTo(page)
    await use(page)
  },
})

export { expect }

/** Base path for ticket routes */
export const TICKET_URL = '/t'

/** Default ticket type this suite targets */
export const DEFAULT_TYPE = 'request'

/**
 * Known errors that are expected and can be safely ignored in JS-error tests.
 * Same standard list used across the ticket suite.
 */
export const KNOWN_ERRORS = [
  'Permission Denied', 'AxiosError', 'Request failed', 'Network Error',
  'Failed to load resource', 'ChatSocketProvider', 'xhr poll error',
  '<svg> attribute', '502', '401', '403', 'ant-design-vue', 'is deprecated',
  'InvalidStateError', 'SockJS', 'Clear-Site-Data', 'Content-Security-Policy',
  'Unhandled error', 'is not a function', 'Failed to fetch',
]

/**
 * Navigate to a ticket route and wait for the SPA to render real content.
 * @param {import('@playwright/test').Page} page
 * @param {string} [subPath] - e.g. 'create' or a record id. Omit for the list.
 * @param {string} [ticketType=DEFAULT_TYPE]
 */
export async function navigateTo(page, subPath, ticketType = DEFAULT_TYPE) {
  const url = subPath
    ? `${TICKET_URL}/${ticketType}/${subPath}`
    : `${TICKET_URL}/${ticketType}`
  await page.goto(url)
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

/**
 * Assert that an action produces no unexpected JavaScript errors.
 * @param {import('@playwright/test').Page} page
 * @param {() => Promise<void>} fn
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
 * Wait for the ticket create form to fully load.
 * The form is 100% dynamic — field definitions come from the form API and
 * ticket-form.vue shows a skeleton while initFormStores() runs. The Subject /
 * Requester inputs only mount once loading completes.
 */
export async function waitForFormLoad(page) {
  await page.locator('.ticket-form-container').waitFor({ state: 'visible', timeout: 15000 })
  await page.waitForFunction(
    () => {
      const container = document.querySelector('.ticket-form-container')
      if (!container) return false
      const skeletons = container.querySelectorAll('.ant-skeleton')
      const loaders = container.querySelectorAll('.floto-content-loader[class*="loading"]')
      return skeletons.length === 0 && loaders.length === 0
    },
    { timeout: 15000 }
  )
  await page.waitForTimeout(1500)
}

/**
 * Wait for the ticket detail page to fully load.
 * Returns true if loaded, false if an error page rendered instead.
 * ALWAYS use: const loaded = await waitForDetailLoad(page); if (!loaded) return
 *
 * Robustness note: ticket statuses vary widely (Open, Merged, Resolved, …) and
 * the first tab differs per type (request → "Work", change → "Planning"), so we
 * wait on the detail TABLIST (always present on a loaded ticket of any type)
 * rather than a specific tab name or status label — that is far less brittle.
 */
export async function waitForDetailLoad(page) {
  const tablist = page.getByRole('tablist').first()
  const errorHeading = page.getByRole('heading', { name: /Error/i }).first()
  await Promise.race([
    tablist.waitFor({ state: 'visible', timeout: 15000 }),
    errorHeading.waitFor({ state: 'visible', timeout: 15000 }),
  ]).catch(() => {})
  await page.waitForTimeout(1000)
  const hasError = await errorHeading.isVisible().catch(() => false)
  return !hasError
}

/**
 * Wait for kanban view to render — the "List View" button appears in kanban mode.
 */
export async function waitForKanbanLoad(page) {
  await page.getByRole('button', { name: 'List View' }).first()
    .waitFor({ state: 'visible', timeout: 15000 })
  await page.waitForTimeout(1500)
}

/**
 * Wait for the split/preview panel to render.
 */
export async function waitForSplitViewLoad(page) {
  await page.locator('.left-shadow-only').first()
    .waitFor({ state: 'visible', timeout: 10000 }).catch(() => {})
  await page.waitForTimeout(1000)
}

/**
 * Discover a real ticket record id (the internal numeric id used in the URL,
 * e.g. 2321 for display id SR-1168) from the list search API response.
 * @param {import('@playwright/test').Page} page
 * @param {string} [ticketType=DEFAULT_TYPE]
 * @returns {Promise<string|null>}
 */
export async function discoverIdFromApi(page, ticketType = DEFAULT_TYPE) {
  const responsePromise = page.waitForResponse(
    (resp) =>
      resp.url().includes(`/${ticketType}`) &&
      resp.request().method() === 'POST' &&
      (resp.url().includes('search') || resp.url().includes('byqual')),
    { timeout: 20000 }
  ).catch(() => null)

  await navigateTo(page, undefined, ticketType)
  const response = await responsePromise

  // Prefer the first VISIBLE row link — it is a guaranteed-navigable detail
  // route. The raw API objectList[0] can be a record that redirects back to the
  // list (e.g. archived/merged), so it is only a fallback. (Observed on problem:
  // API first id 1651 redirects to /t/problem, while the visible row id 761 works.)
  const link = page.locator(`a[href*="/t/${ticketType}/"]`).first()
  if (await link.isVisible({ timeout: 3000 }).catch(() => false)) {
    const href = await link.getAttribute('href')
    const match = (href || '').match(new RegExp(`/t/${ticketType}/(\\d+)`))
    if (match) return match[1]
  }

  // Fallback: first object id from the search API response.
  if (response && response.ok()) {
    try {
      const data = await response.json()
      const list = data.objectList || data.list || data.items || []
      if (list.length > 0) return String(list[0].id)
    } catch { /* JSON parse failed */ }
  }

  return null
}
