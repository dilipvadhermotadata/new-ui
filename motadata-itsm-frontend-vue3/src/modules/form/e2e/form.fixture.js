import { test as base, expect } from '@playwright/test'

/**
 * Shared fixtures for the Form Builder admin module E2E tests.
 *
 * Form is a Designer-shape admin child module (directRoutesAvailable: false)
 * whose routes are imported into admin-routes.js and mounted under /admin/form.
 * The single meaningful route is the builder, parameterised by the entity whose
 * custom-field form is being edited:
 *
 *   /admin/form/:moduleName   (FormBuilder — views/builder.vue)
 *
 * builder.vue lays out two columns:
 *   • Controls (components/controls.vue)  — the draggable field palette
 *   • Preview  (components/preview.vue)    — the drop-target canvas
 *
 * `:moduleName` is license/permission-gated. Live MCP capture on the QA server
 * (pmg user) confirmed these resolve to a rendered builder:
 *     product, vendor, purchase
 * while `user` and `request` redirect to /404 for this account. The specs anchor
 * on `product` (the most reliably available) and treat `purchase` as a second
 * confirmed route. If your environment gates `product`, swap MODULE_NAME below.
 *
 * There is no list / create / detail / search surface — per the e2e-scaffold
 * Designer mapping this module gets smoke (+refresh), access-control and i18n
 * only. Drag-drop, field-property editing and save persistence are QA-owned.
 */
export const test = base.extend({
  formBuilderPage: async ({ page }, use) => {
    await navigateToBuilder(page)
    await use(page)
  },
})

export { expect }

/** Base URL for form routes (mounted under /admin). */
export const MODULE_URL = '/admin/form'

/**
 * Default entity whose custom-field form the builder edits. Live-confirmed to
 * render for the QA `pmg` user. `purchase` is the secondary confirmed route.
 */
export const MODULE_NAME = 'product'
export const SECONDARY_MODULE_NAME = 'purchase'

/** Convenience full paths. */
export const BUILDER_URL = `${MODULE_URL}/${MODULE_NAME}`
export const SECONDARY_BUILDER_URL = `${MODULE_URL}/${SECONDARY_MODULE_NAME}`

/**
 * Known errors that are expected and can be safely ignored — same standard
 * list used by the registry-template / packages / patch / ticket fixtures.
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
 * Navigate to a form-builder route and wait for the SPA shell to paint.
 *   moduleName defaults to the live-confirmed `product` entity.
 */
export async function navigateToBuilder(page, moduleName = MODULE_NAME) {
  const url = `${MODULE_URL}/${moduleName}`
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 90000 })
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

/**
 * Wait for the builder's two-column UI to be ready. Anchors on the palette
 * heading ("Custom Fields") which is module-independent — present whenever the
 * builder mounts (controls.vue).
 */
export async function waitForBuilderLoad(page) {
  await page
    .getByRole('heading', { name: 'Custom Fields', exact: true })
    .first()
    .waitFor({ state: 'visible', timeout: 15000 })
  await page.waitForFunction(
    () => {
      const skeletons = document.querySelectorAll('.ant-skeleton')
      return skeletons.length === 0
    },
    null,
    { timeout: 15000 }
  )
  await page.waitForTimeout(500)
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
