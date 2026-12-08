import { test as base, expect } from '@playwright/test'

/**
 * Fixtures for the IT Infrastructure admin module E2E tests.
 *
 * Admin module under /admin/support-channels
 *
 * Routes:
 *   /admin/support-channels                        → redirects to ldap-configurations
 *   /admin/support-channels/ldap-configurations    → LDAP list
 *   /admin/support-channels/emails                 → Email server config
 *   /admin/support-channels/sso-configuration      → SSO config
 *   /admin/support-channels/scim-provisioning      → SCIM list
 *   /admin/support-channels/support-portal         → Support portal settings
 *   /admin/support-channels/chat                   → Chat config
 *
 * UI shape:
 *   Left-tab navigation with multiple sub-sections (LDAP, Email, SSO, SCIM, etc.)
 *   API: GET /ldap/configuration, POST /outgoing/email/search/byqual
 */
export const test = base.extend({
  itInfraPage: async ({ page }, use) => {
    await page.goto(IT_INFRA_URL)
    await page.waitForLoadState('domcontentloaded')
    await use(page)
  },
})

export { expect }

export const IT_INFRA_URL = '/admin/support-channels'
export const IT_INFRA_LDAP_URL = '/admin/support-channels/ldap-configurations'
export const IT_INFRA_EMAIL_URL = '/admin/support-channels/emails'

export const IT_INFRA_LIST_API = '/outgoing/email/search/byqual'

export const KNOWN_ERRORS = [
  'Permission Denied', 'AxiosError', 'Request failed', 'Network Error',
  'Failed to load resource', 'ChatSocketProvider', 'xhr poll error',
  '<svg> attribute', '502', '401', '403',
  'ant-design-vue', 'is deprecated',
  'InvalidStateError', 'SockJS', 'Clear-Site-Data', 'Content-Security-Policy',
  'Unhandled error', 'is not a function', 'WebSocket connection to',
  'Failed to fetch', 'text/event-stream', 'X-Frame-Options', 'Refused to display',
]

export async function navigateTo(page, subPath = '') {
  const url = subPath ? `${IT_INFRA_URL}/${subPath}` : IT_INFRA_URL
  await page.goto(url, { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => {
    const app = document.querySelector('#app')
    return app && app.innerHTML.length > 200
  }, { timeout: 30000 })
  await page.waitForTimeout(1500)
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

export async function waitForListApiResponse(page) {
  return page.waitForResponse(
    (resp) => resp.url().includes(IT_INFRA_LIST_API) && resp.request().method() === 'POST',
    { timeout: 20000 }
  ).catch(() => null)
}
