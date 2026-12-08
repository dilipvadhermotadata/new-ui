import { test as base, expect } from '@playwright/test'

export const test = base.extend({
  modulePage: async ({ page }, use) => {
    await navigateTo(page)
    await use(page)
  },
})

export { expect }

export const MODULE_URL = '/dashboard'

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
  'Failed to fetch',
  // Vite asset preload warnings — not a functional error
  'Unable to preload CSS',
  'Unable to preload',
]

export async function navigateTo(page, subPath) {
  const url = subPath ? `${MODULE_URL}/${subPath}` : MODULE_URL
  // Use domcontentloaded — 'load' hangs when the server returns an empty
  // response (ERR_EMPTY_RESPONSE) for SPA routes on some proxy configs.
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 })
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

/**
 * Navigate to the main dashboard and discover the first dashboard ID
 * from the managed dashboard list API.
 * Returns string ID or null if no dashboards exist.
 */
export async function discoverDashboardId(page) {
  const responsePromise = page
    .waitForResponse(
      (resp) => resp.url().includes('analytics/dashboard/mylist'),
      { timeout: 20000 }
    )
    .catch(() => null)

  await navigateTo(page)
  const response = await responsePromise

  if (response && response.ok()) {
    try {
      const data = await response.json()
      const list = Array.isArray(data) ? data : data.objectList || data.items || []
      const first = list.find((d) => !d.disabled)
      if (first) return String(first.id)
    } catch {
      // JSON parse failed — fall through to DOM fallback
    }
  }

  // DOM fallback: look for an edit link containing /dashboard/edit/:id
  const editLink = page.locator('a[href*="/dashboard/edit/"]').first()
  if (await editLink.isVisible({ timeout: 3000 }).catch(() => false)) {
    const href = await editLink.getAttribute('href')
    const match = (href || '').match(/\/dashboard\/edit\/(\d+)/)
    if (match) return match[1]
  }

  return null
}
