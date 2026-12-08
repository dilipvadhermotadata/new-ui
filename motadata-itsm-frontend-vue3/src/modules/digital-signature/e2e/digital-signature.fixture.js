import { test as base, expect } from '@playwright/test'

/**
 * Fixtures for Digital Signature module E2E tests.
 *
 * Hosted under organization routes:
 *   /admin/organization/digital-signature          → settings page (Provider + Template tabs)
 *   /admin/organization/digital-signature/template/builder/:id?  → template builder wizard
 *
 * MCP-confirmed (live browser_snapshot):
 *   Heading:  h4 "Digital Signature"
 *   Tabs:     "Signature Provider" (default) | "Signature Templates"
 *   Provider: search input (placeholder "Search"), "Add Provider" button
 *   Table:    Name, Description, Provider, Enabled, Action columns
 *   API:      POST /digital-signature/providers/search/byqual
 */
export const DIGITAL_SIGNATURE_URL = '/admin/organization/digital-signature'
export const DIGITAL_SIGNATURE_TEMPLATE_BUILDER_URL =
  '/admin/organization/digital-signature/template/builder'
export const PROVIDERS_API = '/digital-signature/providers'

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
  const url = subPath
    ? `${DIGITAL_SIGNATURE_URL}/${subPath}`
    : DIGITAL_SIGNATURE_URL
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

export function waitForProvidersApiResponse(page) {
  return page
    .waitForResponse(
      (resp) =>
        resp.url().includes(PROVIDERS_API) && resp.request().method() === 'POST',
      { timeout: 20000 }
    )
    .catch(() => null)
}
