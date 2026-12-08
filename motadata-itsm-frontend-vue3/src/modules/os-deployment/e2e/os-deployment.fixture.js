import { test as base, expect } from '@playwright/test'

/**
 * Fixtures for the OS Deployment admin module E2E tests.
 *
 * Routes:
 *   /admin/os-deployment/deployment         → deployment/list.vue
 *   /admin/os-deployment/deployment/create  → deployment/create.vue
 *   /admin/os-deployment/deployment/:id     → deployment/view.vue
 *   /admin/os-deployment/images             → images/list.vue
 *   /admin/os-deployment/images/add         → images/add.vue (or similar)
 *
 * UI shape: CRUD List (two sub-lists: deployments + images)
 * Note: base route /admin/os-deployment has no direct view (nonLinked: true).
 */
export const test = base.extend({
  osDeploymentPage: async ({ page }, use) => {
    await page.goto(OS_DEPLOYMENT_URL)
    await page.waitForLoadState('domcontentloaded')
    await use(page)
  },
})

export { expect }

export const OS_DEPLOYMENT_BASE_URL = '/admin/os-deployment'
export const OS_DEPLOYMENT_URL = '/admin/os-deployment/deployment'
export const OS_DEPLOYMENT_CREATE_URL = '/admin/os-deployment/deployment/create'
export const OS_DEPLOYMENT_IMAGES_URL = '/admin/os-deployment/images'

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
  const url = subPath ? `${OS_DEPLOYMENT_BASE_URL}/${subPath}` : OS_DEPLOYMENT_URL
  await page.goto(url, { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(
    () => {
      const app = document.querySelector('#app')
      return app && app.children.length > 0 && app.innerHTML.length > 100
    },
    null,
    { timeout: 30000 }
  )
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
  await page.waitForResponse(
    (resp) =>
      resp.url().includes('/os-deployment') &&
      resp.status() === 200,
    { timeout: 15000 }
  ).catch(() => null)
}
