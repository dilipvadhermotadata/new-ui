import { expect } from '@playwright/test'

export const MODULE_URL = '/admin/purchase-management'
export const GL_CODE_URL = '/admin/purchase-management/gl-code'
export const COST_CENTER_URL = '/admin/purchase-management/cost-center'
export const ADDRESS_URL = '/admin/purchase-management/address'

/** Page-load search-API URL fragments (POST). */
export const GL_CODE_API = '/purchase/glcode/search/byqual'
export const COST_CENTER_API = 'costcenter/search/byqual'
export const ADDRESS_API = '/address/template/search/byqual'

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

export async function navigateTo(page, url = GL_CODE_URL) {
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

/**
 * Wait for a list page's FlotoCrudContainer table shell to render.
 * The container renders the search box (#search-box) before data resolves, so
 * we use that as the structural load signal. Returns true when loaded.
 */
export async function waitForListLoad(page) {
  const searchBox = page.locator('#search-box').first()
  await searchBox.waitFor({ state: 'visible', timeout: 15000 }).catch(() => {})
  await page.waitForTimeout(1000)
  return searchBox.isVisible().catch(() => false)
}

/**
 * Navigate to a list page and wait for its page-load search API response.
 * Returns the Response (or null if it never fired).
 *
 * @param {import('@playwright/test').Page} page
 * @param {string} url - one of GL_CODE_URL / COST_CENTER_URL / ADDRESS_URL
 * @param {string} apiFragment - matching *_API URL fragment
 */
export async function navigateAndWaitForSearch(page, url, apiFragment) {
  const responsePromise = page
    .waitForResponse(
      (resp) => resp.url().includes(apiFragment) && resp.request().method() === 'POST',
      { timeout: 20000 }
    )
    .catch(() => null)
  await navigateTo(page, url)
  return responsePromise
}
