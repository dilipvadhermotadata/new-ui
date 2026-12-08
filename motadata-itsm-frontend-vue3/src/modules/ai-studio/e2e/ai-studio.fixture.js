import { test as base, expect } from '@playwright/test'

/**
 * Shared fixtures for the AI Studio module E2E tests.
 *
 * The `ai-studio` module is a thin route shim — its view components live in
 * `src/modules/ai-management/views/ai-studio/`. Routes are mounted under the
 * Admin module, so every URL is prefixed with `/admin`.
 *
 * Route map (all under /admin):
 *   /admin/ai-studio                  → tabbed list (Agents / Teams), card-based
 *   /admin/ai-studio?tab=teams        → Teams tab
 *   /admin/ai-studio/edit/:id         → Edit Agent form  (card click target)
 *   /admin/ai-studio/view/:id         → View Agent (read-only)
 *   /admin/ai-studio/edit-team/:id    → Edit Team form
 *   /admin/ai-studio/view-team/:id    → View Team (read-only)
 *   /admin/ai-text-intelligence       → feature-toggle cards (settings)
 *   /admin/governance                 → tabbed dashboard (Analytics/General/Vector Store)
 *
 * (Create / Create-Team routes are disabled — commented out in ai-studio-routes.js.)
 *
 * Page-load APIs (captured via MCP):
 *   Agents list: POST /api/ai_studio/ai_agent/search/byqual
 *   Teams list:  POST /api/ai_studio/ai_team/search/byqual
 *   Agent detail: GET /api/ai_studio/ai_agent/:id
 *   Team detail:  GET /api/ai_studio/ai_team/:id
 *   Governance:   GET /api/ai_studio/ai_governance_config
 */
export const test = base.extend({
  aiStudioPage: async ({ page }, use) => {
    await page.goto('/admin/ai-studio')
    await page.waitForLoadState('domcontentloaded')
    await use(page)
  },
})

export { expect }

/** Base URL for AI Studio list/detail routes */
export const MODULE_URL = '/admin/ai-studio'

/** Sibling settings routes owned by this module folder */
export const TEXT_INTELLIGENCE_URL = '/admin/ai-text-intelligence'
export const GOVERNANCE_URL = '/admin/governance'

/** Page-load / detail API fragments (matched against request URLs) */
export const AGENT_LIST_API = 'ai_studio/ai_agent/search/byqual'
export const TEAM_LIST_API = 'ai_studio/ai_team/search/byqual'
export const AGENT_DETAIL_API = 'ai_studio/ai_agent/'
export const TEAM_DETAIL_API = 'ai_studio/ai_team/'
export const GOVERNANCE_API = 'ai_studio/ai_governance_config'

/**
 * Known errors that are expected and can be safely ignored.
 * Copied from the shared ticket / my-tasks fixtures — same dev-server noise.
 */
export const KNOWN_ERRORS = [
  'Permission Denied', 'AxiosError', 'Request failed', 'Network Error',
  'Failed to load resource', 'ChatSocketProvider', 'xhr poll error',
  '<svg> attribute', '502', '401', '403',
  'ant-design-vue', 'is deprecated',
  'InvalidStateError',
  'SockJS',
  'Clear-Site-Data',
  'Content-Security-Policy',
  'Unhandled error',
  'is not a function',
  'Failed to fetch',
  'WebSocket connection to',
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
 * Navigate to an absolute app URL and wait for #app to have real content.
 * Pass a full path (e.g. '/admin/ai-studio/edit/8' or '/admin/governance').
 */
export async function navigateToUrl(page, url) {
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
 * Navigate to an AI Studio route and wait for #app content.
 * @param {import('@playwright/test').Page} page
 * @param {string} [subPath] - e.g. 'edit/8', 'view-team/2', or '' for the list
 */
export async function navigateTo(page, subPath) {
  const url = subPath ? `${MODULE_URL}/${subPath}` : MODULE_URL
  await navigateToUrl(page, url)
}

/**
 * Wait for an edit/view detail form to finish loading.
 * The AI Studio detail pages are accordion forms (FlotoFixedView + sections),
 * NOT status-driven detail pages — so we wait on the page header / Back link.
 * Returns true if the detail chrome rendered, false otherwise.
 */
export async function waitForDetailLoad(page) {
  const backLink = page.getByRole('link', { name: 'Back' }).first()
  await backLink.waitFor({ state: 'visible', timeout: 15000 }).catch(() => {})
  await page.waitForTimeout(1000)
  return await backLink.isVisible().catch(() => false)
}

/**
 * Discover the first record id from a list search API.
 * @param {import('@playwright/test').Page} page
 * @param {'agent'|'team'} kind
 * @returns {Promise<string|null>}
 */
export async function discoverIdFromApi(page, kind = 'agent') {
  const apiPath = kind === 'team' ? TEAM_LIST_API : AGENT_LIST_API
  const listUrl = kind === 'team' ? `${MODULE_URL}?tab=teams` : MODULE_URL

  const responsePromise = page.waitForResponse(
    (resp) =>
      resp.url().includes(apiPath) && resp.request().method() === 'POST',
    { timeout: 20000 }
  ).catch(() => null)

  await navigateToUrl(page, listUrl)
  const response = await responsePromise

  if (response && response.ok()) {
    try {
      const data = await response.json()
      const list = data.objectList || data.items || data.list || []
      if (list.length > 0 && list[0].id !== undefined) return String(list[0].id)
    } catch { /* JSON parse failed */ }
  }
  return null
}
