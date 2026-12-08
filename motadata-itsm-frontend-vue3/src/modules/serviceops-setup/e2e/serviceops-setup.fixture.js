import { test as base, expect } from '@playwright/test'

/**
 * Shared fixtures for the ServiceOps Setup wizard E2E tests.
 *
 * ServiceOps Setup is a GATED, one-time setup wizard rendered under the
 * `LoginLayout` at a single authenticated route:
 *   • `/serviceops-setup` — a 5-step wizard (Welcome → Branding → Email Setup →
 *     Technician Invite → Final Review) built with `MSteps`.
 *
 * THE GATE (src/modules/serviceops-setup/views/index.vue:230):
 *   On mount the view fetches the organization. If `organization.productSetupDone`
 *   is `true`, it `router.replace`s to `/dashboard` and the wizard never renders.
 *   In any seeded/real environment setup is already complete, so the wizard is
 *   unreachable by default — navigating there lands on `/dashboard`.
 *
 * HOW THE WIZARD SPECS REACH THE UI:
 *   `openWizard(page, state)` installs `page.route()` stubs that:
 *     1. force `GET /organization` → `productSetupDone: false` (opens the gate), and
 *     2. stub `GET /tenant-setup/product-wizard` → a controllable step state
 *        (defaults to all-`pending`, so the wizard opens on step 1 / Welcome).
 *   These stubs are a legitimate E2E technique for a one-time gated flow — they
 *   never mutate real data, they only let the wizard render so its structure,
 *   navigation, and i18n can be pinned.
 *
 * THE REAL REDIRECT BEHAVIOR is tested WITHOUT any stub in the smoke spec:
 *   an authenticated user with `productSetupDone: true` hitting the route is
 *   redirected to `/dashboard`. That is the genuine default and is asserted live.
 *
 * The route is `public: false`, so these specs run in the `authenticated`
 * Playwright project (with stored auth state). Only the access-control spec
 * runs in the `guest` project.
 */
export const test = base.extend({
  wizardPage: async ({ page }, use) => {
    await openWizard(page)
    await use(page)
  },
})

export { expect }

/** The single wizard route. */
export const MODULE_URL = '/serviceops-setup'

/** Page-load API that gates the wizard (GET). productSetupDone lives here. */
export const ORGANIZATION_API = '/organization'

/** Wizard-state API the view fetches to decide which step to open on (GET). */
export const PRODUCT_WIZARD_API = '/tenant-setup/product-wizard'

/**
 * Known errors that are expected and can be safely ignored.
 * Standard list shared with the other module fixtures. Includes 4xx/5xx +
 * WebSocket noise because the wizard fires background POSTs (updateProductWizard)
 * that may fail against a backend whose setup is already complete.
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
  '500',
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
 * A fresh wizard state — every step pending, so the wizard opens on step 1.
 * NOTE: the GET /tenant-setup/product-wizard body is wrapped in a `{ data: … }`
 * envelope by the backend; the api wrapper reads `response.data`. The stub
 * fulfils with that same envelope (see openWizard).
 */
export const PENDING_WIZARD_STATE = {
  'step-1-welcome': { status: 'pending' },
  'step-2-branding': { status: 'pending' },
  'step-3-email': { status: 'pending' },
  'step-4-technician-invites': { status: 'pending', technician_invites: [] },
}

/**
 * All steps done — `syncCurrentStepWithProgress` lands the wizard on the final
 * "Final Review" step, where the "Launch ServiceOps" finish button is shown.
 */
export const COMPLETED_WIZARD_STATE = {
  'step-1-welcome': { status: 'completed' },
  'step-2-branding': { status: 'completed' },
  'step-3-email': { status: 'skipped' },
  'step-4-technician-invites': { status: 'skipped', technician_invites: [] },
}

/**
 * Welcome + Branding + Email all DONE (email `completed`, not `skipped`) with the
 * Technician Invite step still `pending`. `syncCurrentStepWithProgress` lands the
 * wizard on step 4 (Technician Invite). Email being `completed` makes
 * `isEmailSetupCompleted` true in index.vue, which is what enables the
 * "Send Invites" submit button and hides the "email not configured" warning —
 * the only state in which the invite form's validation surface is reachable.
 */
export const TECHNICIAN_STEP_STATE = {
  'step-1-welcome': { status: 'completed' },
  'step-2-branding': { status: 'completed' },
  'step-3-email': { status: 'completed' },
  'step-4-technician-invites': { status: 'pending', technician_invites: [] },
}

/**
 * Navigate to an absolute path and wait for the SPA shell to paint.
 * Mirrors the tenant-registration fixture's robust shell-wait.
 */
export async function navigateTo(page, path = MODULE_URL) {
  await page.goto(path, { waitUntil: 'domcontentloaded' })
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
 * Install the gate-opening stubs and navigate to the wizard.
 *
 * @param {import('@playwright/test').Page} page
 * @param {object} [wizardState] - GET /tenant-setup/product-wizard payload.
 *                                 Defaults to PENDING_WIZARD_STATE (opens on step 1).
 *
 * Returns once the wizard header ("ServiceOps Setup") and the step rail are
 * visible. Throws (via waitForWizard) if the gate did not open.
 */
export async function openWizard(page, wizardState = PENDING_WIZARD_STATE) {
  await page.route('**/organization**', async (route) => {
    const response = await route.fetch()
    let json
    try {
      json = await response.json()
    } catch {
      return route.continue()
    }
    if (json && typeof json === 'object') {
      // The org endpoint returns either a single object or an { objList: [...] }.
      if (Array.isArray(json.objList)) {
        json.objList = json.objList.map((o) => ({ ...o, productSetupDone: false }))
      }
      json.productSetupDone = false
    }
    return route.fulfill({ response, json })
  })

  await page.route('**/tenant-setup/product-wizard**', async (route) => {
    // Only stub the GET state read; let background POST saves hit the backend.
    if (route.request().method() !== 'GET') return route.continue()
    // Backend wraps the wizard in a `{ data: … }` envelope (api reads response.data).
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ data: wizardState }),
    })
  })

  await navigateTo(page, MODULE_URL)
  await waitForWizard(page)
}

/**
 * Wait for the wizard chrome to be present: the "ServiceOps Setup" header and
 * the 5-item step rail. Anchors on real, stable structure (not a guess).
 */
export async function waitForWizard(page) {
  await page
    .getByRole('heading', { level: 2, name: 'ServiceOps Setup' })
    .waitFor({ state: 'visible', timeout: 15000 })
  await page.locator('.ant-steps-item').first().waitFor({ state: 'visible', timeout: 15000 })
  await page.waitForTimeout(1000)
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
