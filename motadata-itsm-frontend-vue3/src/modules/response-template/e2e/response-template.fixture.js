import { test as base, expect } from '@playwright/test'

/**
 * Co-located E2E fixtures for the Response Template module (Dev-owned).
 *
 * Admin module — routes spread into /admin (admin-routes.js:
 * `...ResponseTemplateRoutes`). The working surface is the list:
 *   /admin/response-template   → views/response-template-container.vue
 *
 * Create / edit happen INLINE via FlotoCrudContainer's form-* slots
 * (a FlotoDrawerForm), opened by the "Create Response Template" button and the
 * row pencil/name. The declared /create and /:id route views pass mismatched
 * props to the fields-only ResponseTemplateForm and appear to be dead code —
 * they are intentionally NOT covered here.
 *
 * List API: POST responsetemplate/search/byqual.
 *
 * MCP-UNVALIDATED selectors are source-derived and validated by the run.
 */
export const test = base.extend({
  templatePage: async ({ page }, use) => {
    await navigateTo(page)
    await use(page)
  },
})

export { expect }

/** Base path for Response Template routes (admin-mounted). */
export const BASE_URL = '/admin/response-template'

/** Page-load + search list API fragment (POST responsetemplate/search/byqual). */
export const SEARCH_API = 'responsetemplate/search/byqual'

export const KNOWN_ERRORS = [
  'Permission Denied', 'AxiosError', 'Request failed', 'Network Error',
  'Failed to load resource', 'ChatSocketProvider', 'xhr poll error',
  '<svg> attribute', '502', '401', '403', 'ant-design-vue', 'is deprecated',
  'InvalidStateError', 'SockJS', 'Clear-Site-Data', 'Content-Security-Policy',
  'Unhandled error', 'is not a function', 'Failed to fetch',
]

/**
 * Navigate to the Response Template list and wait for real content.
 * @param {import('@playwright/test').Page} page
 */
export async function navigateTo(page) {
  await page.goto(BASE_URL)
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

/** The "Create Response Template" toolbar button (MButton, no id, by label). */
export function createButton(page) {
  return page.getByRole('button', { name: /create response template/i }).first()
}

/**
 * Open the inline create drawer and wait for its form to render.
 * Returns once #name-input's <input> is visible (the strong "drawer open" signal).
 */
export async function openCreateDrawer(page) {
  await navigateTo(page)
  await createButton(page).waitFor({ state: 'visible', timeout: 15000 })
  await createButton(page).click()
  await page.locator('#name-input input').first()
    .waitFor({ state: 'visible', timeout: 10000 })
  await page.waitForTimeout(500)
}
