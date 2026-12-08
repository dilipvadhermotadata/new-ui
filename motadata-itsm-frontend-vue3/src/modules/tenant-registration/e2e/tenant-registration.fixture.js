import { test as base, expect } from '@playwright/test'

/**
 * Shared fixtures for the Tenant Registration module E2E tests.
 *
 * Tenant Registration is a PUBLIC auth-flow module (no authentication required),
 * rendered under the `LoginLayout`. It has two public routes:
 *   • `/register`  — the self-service tenant registration form
 *                    (name, email, password, confirm, contact, company, timezone).
 *                    On load it calls `GET /api/public/supported/timezones`.
 *                    Submit posts `POST /api/public/register`.
 *   • `/activate`  — the set-password activation page. It REQUIRES a `?token=`
 *                    query param. Without a token it `router.replace`s to `/404`.
 *                    With a token it calls `GET /api/public/checkvalidity?token=…`;
 *                    a non-404 failure renders an Error alert, a 404 redirects to /404.
 *
 * Because both routes are public, these specs run in the `guest` Playwright
 * project (no storageState).
 */
export const test = base.extend({
  registerPage: async ({ page }, use) => {
    await page.goto(REGISTER_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForLoadState('domcontentloaded')
    await use(page)
  },
})

export { expect }

/** Public route for the registration form. */
export const REGISTER_URL = '/register'

/** Public route for the activation / set-password page (needs ?token=). */
export const ACTIVATE_URL = '/activate'

/** Page-load API the register form fires (GET) to populate the timezone picker. */
export const TIMEZONE_API = '/public/supported/timezones'

/** Registration submit endpoint (POST). */
export const REGISTER_API = '/public/register'

/** Activation-token validity check the activate page fires on mount (GET). */
export const CHECKVALIDITY_API = '/public/checkvalidity'

/**
 * A syntactically-valid base64 token that does not map to a real tenant.
 * The activate page base64-decodes the token only AFTER a successful validity
 * check, so this exercises the failure branch (Error alert), not /404.
 * Decodes to "invalid-token".
 */
export const INVALID_TOKEN = 'aW52YWxpZC10b2tlbg=='

/**
 * Known errors that are expected and can be safely ignored.
 * Same standard list used by the other module fixtures, kept in sync.
 * NOTE: the invalid-token activate flow intentionally triggers a backend 500 on
 * `checkvalidity`; the related console noise (500 / Request failed / AxiosError /
 * Failed to load resource) is covered by this list.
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
 * Navigate to an absolute path and wait for the SPA shell to paint.
 * Pass a full path (e.g. '/register', '/activate?token=…').
 */
export async function navigateTo(page, path) {
  // STRONG: explicit `waitUntil: 'domcontentloaded'`. Default is 'load' which
  // can hang for ~30s on this SPA while late background resources finish.
  await page.goto(path, { waitUntil: 'domcontentloaded' })
  // NOTE: waitForFunction signature is `(fn, arg, options)`. Pass `null` as the
  // 2nd positional so the 3rd arg is honoured as options (see packages fixture).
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

/** Convenience: navigate to the registration form. */
export async function navigateToRegister(page) {
  await navigateTo(page, REGISTER_URL)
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

/**
 * Wait for the registration form to be visible and idle.
 * The form is a vee-validate / AntD vertical layout with floating-label inputs;
 * there is no dedicated `*-form-container` class, so we anchor on the Name input
 * (first required field) and the submit button.
 */
export async function waitForRegisterForm(page) {
  await page
    .locator('#register-btn')
    .waitFor({ state: 'visible', timeout: 15000 })
  await page
    .locator('#name')
    .waitFor({ state: 'visible', timeout: 15000 })
  await page.waitForFunction(
    () => {
      const skeletons = document.querySelectorAll('.ant-skeleton')
      const loaders = document.querySelectorAll('[class*="loading"]')
      return skeletons.length === 0 && loaders.length === 0
    },
    null,
    { timeout: 15000 }
  )
  await page.waitForTimeout(1000)
}
