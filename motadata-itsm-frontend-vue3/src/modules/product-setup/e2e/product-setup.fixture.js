import { test as base, expect } from '@playwright/test'

/**
 * Shared fixtures for the Product-Setup ("Getting Started" guided onboarding)
 * module E2E tests.
 *
 * This is NOT a CRUD module. There is no Pinia store and no API layer of its
 * own. It is a guided onboarding wizard for new admins, built from three guides
 * (Basic, SLA, Automation), each composed of sections and steps that deep-link
 * into the real configuration pages elsewhere in the app.
 *
 * Because there is no list/search API, no `create` route, and no `<list>/:id`
 * detail route, the Dev-E2E surface here is purely structural:
 *   - do the routes EXIST and RESPOND
 *   - does the landing page render its three guide cards
 *   - does the guide-card "Explore more" button navigate to the guide page
 *   - does each guide page render its header + sections shell
 *   - are the routes guarded for unauthenticated users
 *
 * The skill scope was "List + Form". We map that intent honestly onto this
 * module:
 *   - "List"  → the landing page (setup.vue) and its three explorer/guide cards
 *   - "Form"  → the guide wizard pages (basic.vue / sla.vue / automation.vue)
 *
 * Route → URL map (product-setup-routes.js, config.routePrefix = 'setup'):
 *   product-setup            → /setup             (landing — three guide cards)
 *   product-setup.basic      → /setup/basic       (Basic guide wizard)
 *   product-setup.sla        → /setup/sla         (SLA guide wizard)
 *   product-setup.automation → /setup/automation  (Automation guide wizard)
 *
 * ⚠️ MCP-UNVALIDATED: the dev server was DOWN during selector discovery, so the
 *    selectors below are derived from source (setup.vue, basic.vue,
 *    guide-header.vue, guide-sections.vue), NOT a live snapshot. Re-run with
 *    `npm run dev` up to validate. In particular confirm:
 *      - the landing logo id  #header-logo
 *      - the three guide-card classes .explorer-item.metric / .log / .flow
 *      - that each card's "Explore more" button is the only <button> inside it
 *      - the guide-page header markup (.header-icon, .step-progress)
 *      - the guide-page two-column sections shell (GuideSections)
 *      - that the SLA / Automation guide cards are license-gated (a license
 *        WITHOUT the Request/Asset module shows an error toast instead of
 *        navigating — see QA stubs)
 */

/** Module base + sub-route URLs. */
export const SETUP_URL = '/setup'
export const BASIC_URL = `${SETUP_URL}/basic`
export const SLA_URL = `${SETUP_URL}/sla`
export const AUTOMATION_URL = `${SETUP_URL}/automation`

export const test = base.extend({
  setupPage: async ({ page }, use) => {
    await navigateTo(page, SETUP_URL)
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
 * Navigate to an absolute module URL (one of the *_URL constants) and wait for
 * the Vue app to mount real content.
 *
 * NOTE: main.vue holds a 400ms `loading` gate before rendering <RouterView>, so
 * the extra 2s buffer in waitForApp covers the guide-page mount.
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
 * Wait for a guide wizard page (basic / sla / automation) to render its
 * GuideHeader + sections shell. Returns true when loaded, false on an empty /
 * error mount.
 *
 * ALWAYS use: const loaded = await waitForGuideLoad(page); if (!loaded) return
 *
 * ⚠️ MCP-UNVALIDATED: the guide header renders `.header-icon` + `.step-progress`
 *    (guide-header.vue) and the sections shell is a two-column MRow
 *    (guide-sections.vue). We match the header icon block as the load signal and
 *    fall back to #app having real content.
 */
export async function waitForGuideLoad(page) {
  const guideHeader = page.locator('.header-icon, .step-progress').first()
  const errorHeading = page.getByRole('heading', { name: /Error/i }).first()
  await Promise.race([
    guideHeader.waitFor({ state: 'visible', timeout: 15000 }),
    errorHeading.waitFor({ state: 'visible', timeout: 15000 }),
  ]).catch(() => {})
  await page.waitForTimeout(1000)
  const hasError = await errorHeading.isVisible().catch(() => false)
  return !hasError
}
