import { test as base, expect } from '@playwright/test'

/**
 * Shared fixtures for the Admin control-panel landing page E2E tests.
 *
 * SCOPE: this suite covers ONLY admin's own surface — the /admin landing page
 * (views/list.vue → AdminCardListContainer). The admin module imports ~45
 * child route groups (users, sla, form, …); each of those belongs to its own
 * module's e2e suite and is explicitly out of scope here.
 *
 * The landing page is a client-rendered card hub:
 *   - route: /admin
 *   - renders a filterable grid of ModuleCards built from admin-module-map.js,
 *     gated by license + the user's allowed modules
 *   - fires NO page-load API — there is no search/byqual call to assert
 *
 * views/main.vue guards the module: if the user lacks 'admin' in their allowed
 * modules it router.replace's to /404. Smoke tolerates this via content-length
 * assertions rather than a hard URL match.
 *
 * MCP-UNVALIDATED: live selector capture was unavailable when this fixture was
 * generated (login failed in the local dev environment). Selectors are derived
 * from admin-card-list-container.vue + module-card.vue and the patterns proven
 * in the sibling admin specs. Refresh on the first live MCP run that succeeds.
 */
export const test = base.extend({
  adminPage: async ({ page }, use) => {
    await page.goto(MODULE_URL)
    await page.waitForLoadState('domcontentloaded')
    await use(page)
  },
})

export { expect }

/** Base URL for the admin landing page. */
export const MODULE_URL = '/admin'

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
 * Navigate to the admin landing page and wait for the SPA shell to paint.
 * 90s nav timeout because the admin bundle is large and cold-compiles slowly.
 */
export async function navigateTo(page) {
  await page.goto(MODULE_URL, { waitUntil: 'domcontentloaded', timeout: 90000 })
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

/** Convenience alias. */
export async function navigateToList(page) {
  await navigateTo(page)
}

/**
 * The admin landing search/filter input. It is a FlotoFormItem text input in
 * the AdminPage breadcrumb slot with placeholder t('search')
 * (admin-card-list-container.vue:8-17). Anchor on the placeholder.
 */
export function searchInput(page) {
  return page.locator('input[placeholder="Search"]').first()
}

/** Module category cards rendered in the grid (module-card.vue:2). */
export function moduleCards(page) {
  return page.locator('.single-card')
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
