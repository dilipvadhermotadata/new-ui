import { test as base, expect } from '@playwright/test'

/**
 * Co-located E2E fixtures for the User Survey module (Dev-owned).
 *
 * Admin module — routes spread into /admin (admin-routes.js:
 * `...UserSurveyRoutes`). Six routes under /admin/user-survey:
 *   ''                        → views/list.vue        (survey list)
 *   :id                       → views/view.vue        (survey detail — DetailView)
 *   schedule-survey           → schedule-survey/list   (scheduled surveys list)
 *   create-schedule-survey    → schedule-survey/create (schedule create form)
 *   schedule-survey/:id       → schedule-survey/edit   (schedule edit)
 *   schedule-survey-form/:id  → survey-form-design      (form designer)
 *
 * Create of a survey is INLINE: FlotoCrudContainer form slots (a drawer) opened
 * by #create-user-survey-btn (license-gated: admin.user_survey_management). On
 * create it navigates to the detail view. Row click → detail.
 *
 * APIs:
 *   survey list   POST /user_survey/search/byqual
 *   survey detail GET  /user_survey/<id>
 *   schedule list POST /user_survey_schedule/search/byqual
 *
 * MCP-UNVALIDATED: dev server was DOWN during scaffold (curl → 000). Selectors
 * are source-derived and validated by the run.
 */
export const test = base.extend({
  surveyPage: async ({ page }, use) => {
    await navigateTo(page)
    await use(page)
  },
})

export { expect }

/** Base path for User Survey routes (admin-mounted). */
export const BASE_URL = '/admin/user-survey'

/** Sub-route paths. */
export const SCHEDULE_LIST_PATH = 'schedule-survey'
export const SCHEDULE_CREATE_PATH = 'create-schedule-survey'

/** API fragments. */
export const SURVEY_LIST_API = '/user_survey/search/byqual'
export const SURVEY_DETAIL_API = '/user_survey/' // GET /user_survey/<id>
export const SCHEDULE_LIST_API = '/user_survey_schedule/search/byqual'

export const KNOWN_ERRORS = [
  'Permission Denied', 'AxiosError', 'Request failed', 'Network Error',
  'Failed to load resource', 'ChatSocketProvider', 'xhr poll error',
  '<svg> attribute', '502', '401', '403', 'ant-design-vue', 'is deprecated',
  'InvalidStateError', 'SockJS', 'Clear-Site-Data', 'Content-Security-Policy',
  'Unhandled error', 'is not a function', 'Failed to fetch',
]

/**
 * Navigate to a User Survey route and wait for real content.
 * @param {import('@playwright/test').Page} page
 * @param {string} [subPath] - '<id>', 'schedule-survey', 'create-schedule-survey', etc.
 */
export async function navigateTo(page, subPath) {
  const url = subPath ? `${BASE_URL}/${subPath}` : BASE_URL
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
  const unexpected = errors.filter(
    (msg) => !KNOWN_ERRORS.some((known) => msg.includes(known))
  )
  expect(unexpected).toEqual([])
}

/** The "Create User Survey" button (license-gated). */
export function createButton(page) {
  return page.locator('#create-user-survey-btn').first()
}

/** The list FlotoSearchBar input (placeholder varies; match the search box). */
export function searchBarInput(page) {
  return page.locator('[class*="search-bar"] input, input[placeholder*="search" i]').first()
}

/**
 * Open the inline create-survey drawer (assumes the create button is visible —
 * guard with a test.skip on createButton visibility first). Waits for the form's
 * #name-input <input>.
 */
export async function openCreateDrawer(page) {
  await createButton(page).click()
  await page.locator('#name-input input').first()
    .waitFor({ state: 'visible', timeout: 10000 })
  await page.waitForTimeout(500)
}

/**
 * Discover a real survey id from the list search API (POST search/byqual →
 * objectList[0].id). Returns the id string or null when the list is empty.
 * @returns {Promise<string|null>}
 */
export async function discoverIdFromApi(page) {
  const responsePromise = page.waitForResponse(
    (resp) => resp.url().includes(SURVEY_LIST_API) && resp.request().method() === 'POST',
    { timeout: 20000 }
  ).catch(() => null)

  await navigateTo(page)
  const response = await responsePromise
  if (response && response.ok()) {
    try {
      const data = await response.json()
      const list = data.objectList || data.items || []
      if (list.length > 0) return String(list[0].id)
    } catch { /* json parse failed */ }
  }
  return null
}
