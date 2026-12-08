import { test as base, expect } from '@playwright/test'

/**
 * Co-located E2E fixtures for the SLA module (Dev-owned).
 *
 * Admin CRUD module — routes are spread into the /admin tree
 * (admin-routes.js: `...SlaRoutes`), so the URL base is `/admin/sla`:
 *   list   → /admin/sla                       (FlotoCrudContainer as-table)
 *   create → /admin/sla/create                (SlaForm record surface)
 *   edit   → /admin/sla/<moduleName>/<id>      (SlaForm — combined edit/detail)
 *
 * NOTE: the edit route takes TWO path params (`:moduleName/:id`), e.g.
 * `/admin/sla/request/8`. There is no separate read-only detail route —
 * `edit` IS the record surface.
 *
 * MCP-UNVALIDATED: the dev server was DOWN during scaffold (curl → 000) and
 * translation JSON is loaded from the backend (not in the repo). Selectors are
 * derived from source `id`s; text assertions use composed-i18n expectations and
 * tolerant regexes. Re-validate against a live server when one is available.
 */
export const test = base.extend({
  slaPage: async ({ page }, use) => {
    await navigateTo(page)
    await use(page)
  },
})

export { expect }

/** Base path for SLA routes (admin-mounted). */
export const BASE_URL = '/admin/sla'

/** Page-load list search API fragment (POST <moduleName>/slapolicy/search/byqual). */
export const SEARCH_API = 'slapolicy/search/byqual'

/** Single-record GET API fragment (GET <moduleName>/slapolicy/<id>). */
export const RECORD_API = 'slapolicy/'

export const KNOWN_ERRORS = [
  'Permission Denied', 'AxiosError', 'Request failed', 'Network Error',
  'Failed to load resource', 'ChatSocketProvider', 'xhr poll error',
  '<svg> attribute', '502', '401', '403', 'ant-design-vue', 'is deprecated',
  'InvalidStateError', 'SockJS', 'Clear-Site-Data', 'Content-Security-Policy',
  'Unhandled error', 'is not a function', 'Failed to fetch',
]

/**
 * Navigate to an SLA route and wait for real content.
 * @param {import('@playwright/test').Page} page
 * @param {string} [subPath] - 'create', '<moduleName>/<id>', etc.
 */
export async function navigateTo(page, subPath) {
  const url = subPath ? `${BASE_URL}/${subPath}` : BASE_URL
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

/** The page header — FlotoPageHeader bar on create/edit; toolbar area on list. */
export function pageHeader(page) {
  return page.locator('.floto-page-header, [class*="page-header"]').first()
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
 * Wait for the SlaForm (create/edit) to finish its skeleton load.
 * The form lives inside FlotoFixedView; the name input (#sla-name-input) is the
 * first required field and only renders once FlotoContentLoader resolves.
 */
export async function waitForFormLoad(page) {
  await page.locator('#sla-name-input, #create-update-sla-btn').first()
    .waitFor({ state: 'visible', timeout: 15000 })
  await page.waitForFunction(
    () => {
      const skeletons = document.querySelectorAll('.ant-skeleton')
      return skeletons.length === 0
    },
    { timeout: 15000 }
  ).catch(() => {})
  await page.waitForTimeout(1000)
}

/**
 * Discover a real edit sub-path (`<moduleName>/<id>`) from the list DOM.
 * Rows link to /admin/sla/<moduleName>/<id> via FlotoLink. Returns the captured
 * `<moduleName>/<id>` segment (e.g. 'request/8') or null when the list is empty.
 * @returns {Promise<string|null>}
 */
export async function discoverEditPathFromList(page) {
  await navigateTo(page)
  const candidates = page.locator(`a[href*="${BASE_URL}/"]`)
  await candidates.first().waitFor({ state: 'visible', timeout: 12000 }).catch(() => {})
  await page.waitForTimeout(500)
  const count = await candidates.count()
  for (let i = 0; i < count; i++) {
    const href = await candidates.nth(i).getAttribute('href')
    // Match /admin/sla/<moduleName>/<id> but NOT /admin/sla/create
    const m = (href || '').match(/\/admin\/sla\/([a-z_]+\/\d+)(?:$|[/?#])/i)
    if (m && !m[1].startsWith('create')) return m[1]
  }
  return null
}
