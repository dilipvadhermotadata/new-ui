import { expect } from '@playwright/test'

export const MODULE_URL = '/admin/asset-management'
export const ASSET_TYPES_URL = '/admin/asset-management/asset-types'
export const ASSET_GROUP_URL = '/admin/asset-management/asset-group'
export const SOFTWARE_CATEGORY_URL = '/admin/asset-management/software-category'
export const PRODUCT_TYPE_URL = '/admin/asset-management/product-type'
export const DISCOVERY_URL = '/admin/asset-management/discovery'

export const KNOWN_ERRORS = [
  'Permission Denied', 'AxiosError', 'Request failed', 'Network Error',
  'Failed to load resource', 'ChatSocketProvider', 'xhr poll error',
  '<svg> attribute', '502', '401', '403',
  'ant-design-vue', 'is deprecated',
  'InvalidStateError', 'SockJS', 'Clear-Site-Data', 'Content-Security-Policy',
  'Unhandled error', 'is not a function', 'WebSocket connection to',
  'Failed to fetch', 'text/event-stream', 'X-Frame-Options', 'Refused to display',
]

export async function navigateTo(page, url = ASSET_TYPES_URL) {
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
