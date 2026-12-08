import { test as base, expect } from '@playwright/test'

export const test = base.extend({
  reportsPage: async ({ page }, use) => {
    await page.goto(REPORTS_URL)
    await page.waitForLoadState('domcontentloaded')
    await use(page)
  },
})

export { expect }

export const REPORTS_URL = '/reports'
export const DEFAULT_MODULE = 'request' // used for parameterized routes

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
]

export async function navigateTo(page, subPath) {
  const url = subPath ? `${REPORTS_URL}/${subPath}` : REPORTS_URL
  await page.goto(url)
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
  const unexpected = errors.filter((msg) => !KNOWN_ERRORS.some((known) => msg.includes(known)))
  expect(unexpected).toEqual([])
}

export async function waitForFormLoad(page) {
  await page.waitForFunction(
    () => {
      const app = document.querySelector('#app')
      if (!app || app.children.length === 0) return false
      const skeletons = document.querySelectorAll('.ant-skeleton')
      const loaders = document.querySelectorAll('[class*="loading"]')
      return skeletons.length === 0 && loaders.length === 0
    },
    { timeout: 15000 }
  )
  await page.waitForTimeout(1500)
}

// Discovers a real report ID + moduleName from the list API.
// Returns { id, moduleName } or null if no records exist.
export async function discoverReportFromApi(page) {
  const responsePromise = page
    .waitForResponse(
      (resp) =>
        resp.url().includes('analytics/report/') &&
        resp.url().includes('/search/byqual') &&
        resp.request().method() === 'POST',
      { timeout: 20000 }
    )
    .catch(() => null)

  await navigateTo(page)
  const response = await responsePromise

  if (response && response.ok()) {
    try {
      const data = await response.json()
      const list = data.objectList || []
      if (list.length > 0) {
        const item = list[0]
        // Extract moduleName from the request URL: analytics/report/{moduleName}/search/byqual
        const urlMatch = response.url().match(/analytics\/report\/([^/]+)\/search/)
        const moduleName = urlMatch ? urlMatch[1] : DEFAULT_MODULE
        return { id: String(item.id), moduleName }
      }
    } catch {
      /* ignore JSON parse errors */
    }
  }

  // DOM fallback: look for a preview link
  const link = page.locator('a[href*="/reports/"]').first()
  if (await link.isVisible({ timeout: 3000 }).catch(() => false)) {
    const href = await link.getAttribute('href')
    const match = (href || '').match(/\/reports\/([^/]+)\/(\d+)/)
    if (match) return { moduleName: match[1], id: match[2] }
  }

  return null
}

export async function waitForDetailLoad(page) {
  // Reports preview page has a preview button and export buttons, no status button
  const previewBtn = page
    .locator('button:has-text("Preview"), .ant-btn:has-text("Preview")')
    .first()
  const errorHeading = page.getByRole('heading', { name: /Error|Not Found/i }).first()
  await Promise.race([
    previewBtn.waitFor({ state: 'visible', timeout: 20000 }),
    errorHeading.waitFor({ state: 'visible', timeout: 20000 }),
  ]).catch(() => {})
  await page.waitForTimeout(1000)
  const hasError = await errorHeading.isVisible().catch(() => false)
  return !hasError
}
