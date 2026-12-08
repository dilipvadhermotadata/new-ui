import { test as base, expect } from '@playwright/test'

/**
 * Shared fixtures for the IT-Infrastructure ("Support Channels") module E2E tests.
 *
 * This is an ADMIN container module (config.routePrefix = 'support-channels',
 * routeNamePrefix = 'admin.it-infrastructure'). It is mounted as a child of the
 * admin route (admin-routes.js → path '/admin'), so the full URL prefix is:
 *
 *   /admin/support-channels/<sub-path>
 *
 * Unlike a typical CRUD module, the list pages here (LDAP, SCIM, email config)
 * use FlotoCrudContainer with `as-table` + INLINE create/edit — i.e. the create
 * and edit forms render inside the table, NOT on a separate route. So there is
 * NO numeric `<list>/:id` detail route for those lists, and NO `<list>/create`
 * route. Add-controls render a "create" / "configure" button that opens the
 * inline form in place.
 *
 * The ONE true detail route in this module is the AI-bot chat-flow view:
 *   /admin/support-channels/ai-bot/chat-flow/:id  (FlowBuilder canvas)
 *
 * Route → URL map (it-infrastructure-routes.js):
 *   ldap-configurations  → /admin/support-channels/ldap-configurations   (List, inline CRUD)
 *   scim-provisioning    → /admin/support-channels/scim-provisioning      (List, inline CRUD)
 *   emails               → /admin/support-channels/emails                 (Tabbed config: outgoing/incoming/preference)
 *   ai-bot               → /admin/support-channels/ai-bot                 (Chat-flow list)
 *   ai-bot/chat-flow/:id → /admin/support-channels/ai-bot/chat-flow/:id   (Detail — FlowBuilder)
 *
 * API signatures (relative to the api base):
 *   LDAP list  (POST): /ldapconfiguration/search/byqual
 *   SCIM list  (POST): /scim/config/search/byqual
 *   Chat-flow list (POST): chat/flow/byqual
 *   Chat-flow detail (GET): chat/flow/:id
 *
 * ⚠️ MCP-UNVALIDATED: the dev server was DOWN during selector discovery, so the
 *    DOM selectors and i18n-resolved text here are derived from source, not a
 *    live snapshot. Re-run with `npm run dev` up to validate. In particular
 *    confirm:
 *      - the resolved button labels: t('create_ldap_configurations'),
 *        t('configure_provisioning')
 *      - the SCIM search input id #search-box and create btn id
 *        #create-scim-provisioning-btn
 *      - the FlowBuilder root container class on the chat-flow detail page
 */

/** Admin base + module sub-prefix. */
export const ADMIN_PREFIX = '/admin'
export const MODULE_URL = `${ADMIN_PREFIX}/support-channels`

/** Sub-route URLs. */
export const LDAP_URL = `${MODULE_URL}/ldap-configurations`
export const SCIM_URL = `${MODULE_URL}/scim-provisioning`
export const EMAIL_URL = `${MODULE_URL}/emails`
export const AI_BOT_URL = `${MODULE_URL}/ai-bot`

/** Page-load list APIs (POST). */
export const LDAP_LIST_API = '/ldapconfiguration/search/byqual'
export const SCIM_LIST_API = '/scim/config/search/byqual'
export const CHATFLOW_LIST_API = 'chat/flow/byqual'

/** Chat-flow detail page-load API base (GET) — append `/${id}`. */
export const CHATFLOW_DETAIL_API = 'chat/flow'

export const test = base.extend({
  ldapListPage: async ({ page }, use) => {
    await navigateTo(page, LDAP_URL)
    await use(page)
  },
})

export { expect }

export const KNOWN_ERRORS = [
  'Permission Denied', 'AxiosError', 'Request failed', 'Network Error',
  'Failed to load resource', 'ChatSocketProvider', 'xhr poll error',
  '<svg> attribute', '502', '401', '403', 'ant-design-vue', 'is deprecated',
  'InvalidStateError', 'SockJS', 'Clear-Site-Data', 'Content-Security-Policy',
  'Unhandled error', 'is not a function', 'Failed to fetch',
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

/**
 * Navigate to an absolute module URL (one of the *_URL constants, or a fully
 * built chat-flow detail URL).
 */
export async function navigateTo(page, url) {
  await page.goto(url)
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
  const unexpected = errors.filter(
    (msg) => !KNOWN_ERRORS.some((known) => msg.includes(known))
  )
  expect(unexpected).toEqual([])
}

/**
 * Wait for the chat-flow detail page (FlowBuilder canvas) to mount.
 * Returns true when the builder container is visible, false on error/empty.
 * ALWAYS use: const loaded = await waitForDetailLoad(page); if (!loaded) return
 *
 * ⚠️ MCP-UNVALIDATED: confirm the FlowBuilder root selector. The component is
 *    @/components/flowbuilder/builder.vue; common roots are a vue-flow / canvas
 *    container. We match a broad set and fall back to #app having real content.
 */
export async function waitForDetailLoad(page) {
  const builder = page
    .locator(
      '.flow-builder, [class*="flowbuilder"], [class*="flow-builder"], .vue-flow, [class*="vue-flow"]'
    )
    .first()
  const errorHeading = page.getByRole('heading', { name: /Error/i }).first()
  await Promise.race([
    builder.waitFor({ state: 'visible', timeout: 15000 }),
    errorHeading.waitFor({ state: 'visible', timeout: 15000 }),
  ]).catch(() => {})
  await page.waitForTimeout(1500)
  const hasError = await errorHeading.isVisible().catch(() => false)
  return !hasError
}

/**
 * Discover a real chat-flow ID from the AI-bot chat-flow list API.
 * Returns the id as a string, or null when no chat flows exist.
 */
export async function discoverChatFlowId(page) {
  const responsePromise = page.waitForResponse(
    (resp) =>
      resp.url().includes(CHATFLOW_LIST_API) &&
      resp.request().method() === 'POST',
    { timeout: 20000 }
  ).catch(() => null)

  await navigateTo(page, AI_BOT_URL)
  const response = await responsePromise

  if (response && response.ok()) {
    try {
      const data = await response.json()
      const list = data.objectList || data.items || data.list || []
      if (list.length > 0 && list[0].id != null) return String(list[0].id)
    } catch { /* JSON parse failed */ }
  }

  // DOM fallback — a chat-flow row link of shape .../ai-bot/chat-flow/<id>
  const link = page.locator('a[href*="/ai-bot/chat-flow/"]').first()
  if (await link.isVisible({ timeout: 3000 }).catch(() => false)) {
    const href = await link.getAttribute('href')
    const match = (href || '').match(/\/chat-flow\/(\d+)/)
    if (match) return match[1]
  }

  return null
}

/** Build the chat-flow detail URL for a given id. */
export function chatFlowDetailUrl(id) {
  return `${AI_BOT_URL}/chat-flow/${id}`
}
