import { test as base, expect } from '@playwright/test'

/**
 * Shared fixtures for the Patch Management admin module E2E tests.
 *
 * Patch Management is mounted under /admin/patch-management (the module has
 * `directRoutesAvailable: false` in its config, so routes are nested inside
 * `admin-routes.js`). Hitting the bare base URL redirects to
 * `/admin/patch-management/patch-settings` (per patch-management-routes.js).
 *
 * Routes (all defined in src/modules/patch-management/patch-management-routes.js):
 *   /admin/patch-management                        → redirect to /patch-settings
 *   /admin/patch-management/patch-settings         (tabbed admin settings)
 *   /admin/patch-management/deployment-management  (tabbed deployment lists)
 *   /admin/patch-management/deployment-policy      (inline-CRUD deployment policies)
 *   /admin/patch-management/system-health-settings (read-only / editable form)
 *   /admin/patch-management/create-computer-groups (form — create)
 *   /admin/patch-management/edit-computer-groups/:id (form — edit)
 *   /admin/patch-management/red-hat-patch-settings (conditional settings)
 */
export const test = base.extend({
  patchManagementPage: async ({ page }, use) => {
    await page.goto(MODULE_URL, { waitUntil: 'domcontentloaded', timeout: 90000 })
    await use(page)
  },
})

export { expect }

export const MODULE_URL = '/admin/patch-management'

// Settled URL after the bare module URL hits the redirect.
export const DEFAULT_LANDING_URL = '/admin/patch-management/patch-settings'

// Direct route paths (used for both navigation and URL assertions).
export const ROUTES = {
  PATCH_SETTINGS: '/admin/patch-management/patch-settings',
  DEPLOYMENT_MANAGEMENT: '/admin/patch-management/deployment-management',
  DEPLOYMENT_POLICY: '/admin/patch-management/deployment-policy',
  SYSTEM_HEALTH_SETTINGS: '/admin/patch-management/system-health-settings',
  CREATE_COMPUTER_GROUPS: '/admin/patch-management/create-computer-groups',
  EDIT_COMPUTER_GROUPS: '/admin/patch-management/edit-computer-groups',
  RED_HAT_PATCH_SETTINGS: '/admin/patch-management/red-hat-patch-settings',
}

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
 * Navigate to a patch-management sub-path and wait for the SPA shell to paint.
 * Pass a full path (e.g. ROUTES.PATCH_SETTINGS) — the helper does no joining.
 *
 * Patch Management imports a lot of admin sub-components on cold compile
 * (8-tab admin settings, deployment-management, etc.). 90s navigation timeout
 * is intentional — the default 30s flakes on first Vite dev-server hit.
 */
export async function navigateTo(page, path = MODULE_URL) {
  await page.goto(path, { waitUntil: 'domcontentloaded', timeout: 90000 })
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
 * Wait for the create-computer-groups form to be visible. The form's first
 * required field is `#name-input` (see create-computer-groups.vue:18).
 */
export async function waitForComputerGroupFormLoad(page) {
  await page.locator('#name-input input').waitFor({ state: 'visible', timeout: 15000 })
  await page.waitForTimeout(1000)
}
