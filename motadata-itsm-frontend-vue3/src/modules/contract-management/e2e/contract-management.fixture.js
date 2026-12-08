import { expect } from '@playwright/test'

export const MODULE_URL = '/admin/contract-management'
export const CONTRACT_TYPES_URL = '/admin/contract-management/contract-types'

/** Page-load + create API path. POST /contracttype/search/byqual on load, POST /contracttype on create. */
export const CONTRACT_TYPE_API = '/contracttype'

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
  'text/event-stream',
  'X-Frame-Options',
  'Refused to display',
]

export async function navigateTo(page, url = CONTRACT_TYPES_URL) {
  await page.goto(url)
  await page.waitForFunction(
    () => {
      const app = document.querySelector('#app')
      return app && app.children.length > 0 && app.innerHTML.length > 100
    },
    { timeout: 15000 }
  )
}

export async function assertNoJsErrors(page, fn) {
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  await fn()
  const unexpected = errors.filter((msg) => !KNOWN_ERRORS.some((k) => msg.includes(k)))
  expect(unexpected).toEqual([])
}

export async function waitForListApiResponse(page) {
  await page
    .waitForResponse((resp) => resp.url().includes('/contracttype') && resp.status() === 200, {
      timeout: 10000,
    })
    .catch(() => null)
}

/**
 * Open the create/edit drawer and wait for its form to be visible.
 * The drawer is rendered by FlotoCrudContainer; the name input id is `name-input`.
 * MCP-UNVALIDATED: confirm the drawer container class on a live app.
 */
export async function openCreateDrawer(page) {
  // MCP-UNVALIDATED: button id `create-contact-type-btn` (note: source has this exact typo).
  const createBtn = page.locator('#create-contact-type-btn').first()
  await createBtn.click()
  // The FlotoFormItem with id="name-input" lives inside the drawer.
  await page
    .locator('#name-input, .ant-drawer-content, [class*="drawer"]')
    .first()
    .waitFor({ state: 'visible', timeout: 10000 })
  await page.waitForTimeout(800)
}
