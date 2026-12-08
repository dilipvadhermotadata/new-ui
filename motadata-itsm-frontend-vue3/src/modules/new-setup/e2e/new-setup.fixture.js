import { test as base, expect } from '@playwright/test'

/**
 * Shared fixtures for the Product Setup Center (new-setup) E2E tests.
 *
 * new-setup is a Dashboard-shape onboarding hub with a single top-level route
 * (config.routePrefix='setup', directRoutesAvailable:true):
 *
 *   /setup   (setup.vue — the Setup Center)
 *
 * The page renders an overall-progress indicator plus 19+ ITSM capability cards
 * (Request Management, Automation, Users, Support Channels, …) inside collapse
 * panels. Each card holds sections/rows that deep-link into admin routes and can
 * be marked complete. Card/row visibility is license + permission dependent.
 *
 * Live capture on the QA server (pmg user) confirmed the page renders with the
 * title "Setup Center - Configure your ServiceOps", an "Overall progress" label,
 * a "Skip the Initial Setup" link, and the capability-card collapse headers.
 *
 * This is NOT a CRUD list or a stepper wizard — there is no list/create/detail/
 * search surface, so per the e2e-scaffold Dashboard mapping it gets smoke
 * (+refresh), access-control, i18n and dashboard-widget specs only. Marking
 * sections complete, Setup-row navigation and skip-preference persistence are
 * QA-owned workflows.
 */
export const test = base.extend({
  setupCenterPage: async ({ page }, use) => {
    await navigateToSetup(page)
    await use(page)
  },
})

export { expect }

/** Top-level route for the Setup Center. */
export const SETUP_URL = '/setup'

/** Live-captured, translated anchor strings (used by smoke + i18n). */
export const TITLE_TEXT = 'Setup Center - Configure your ServiceOps'
export const PROGRESS_LABEL = 'Overall progress'
export const SKIP_LINK_TEXT = 'Skip the Initial Setup'

/**
 * Known errors that are expected and can be safely ignored — same standard
 * list used by the form / registry-template / ticket fixtures.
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

/** Navigate to /setup and wait for the SPA shell to paint. */
export async function navigateToSetup(page) {
  await page.goto(SETUP_URL, { waitUntil: 'domcontentloaded', timeout: 90000 })
  await page.waitForFunction(
    () => {
      const app = document.querySelector('#app')
      return app && app.children.length > 0 && app.innerHTML.length > 100
    },
    null,
    { timeout: 30000 }
  )
  await page.waitForTimeout(2500)
}

/**
 * Wait for the Setup Center to settle. Anchors on the title text which is the
 * first stable, license-independent element on the page.
 */
export async function waitForSetupLoad(page) {
  await page
    .getByText(TITLE_TEXT, { exact: false })
    .first()
    .waitFor({ state: 'visible', timeout: 15000 })
  await page.waitForFunction(
    () => document.querySelectorAll('.ant-skeleton').length === 0,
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
