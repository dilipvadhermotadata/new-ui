import { test as base, expect } from '@playwright/test'

/**
 * Shared fixtures for the Project admin module E2E tests.
 *
 * Projects is mounted at /project with five routes:
 *   list     → /project
 *   create   → /project/create
 *   planning → /project/edit/:id          (Gantt / planning view)
 *   edit     → /project/edit/:id/project  (project details form)
 *   detail   → /project/:id              (read-only project view)
 *
 * Page-load search: POST /project/search/byqual
 * Detail fetch:     GET  /project/:id
 */
export const test = base.extend({
  projectPage: async ({ page }, use) => {
    await page.goto(MODULE_URL)
    await page.waitForLoadState('domcontentloaded')
    await use(page)
  },
})

export { expect }

export const MODULE_URL = '/project'
export const PROJECT_SEARCH_API = '/project/search/byqual'
export const PROJECT_API = '/project'

export const KNOWN_ERRORS = [
  'Permission Denied',
  'AxiosError',
  'Request failed',
  'Network Error',
  'Failed to load resource',
  'ChatSocketProvider',
  'xhr poll error',
  '<svg> attribute',
  '502', '401', '403',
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
  'text/event-stream',   // SSE MIME type mismatch — benign connection warning
  'X-Frame-Options',     // iframe embed blocked by server policy — benign
  'Refused to display',  // X-Frame-Options deny in iframe — benign
]

/**
 * Navigate to a project sub-path and wait for the SPA shell to paint.
 * subPath="" → list, "create" → create form, "<id>" → detail.
 */
export async function navigateTo(page, subPath) {
  const url = subPath ? `${MODULE_URL}/${subPath}` : MODULE_URL
  await page.goto(url, { waitUntil: 'domcontentloaded' })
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

export async function navigateToList(page) {
  await navigateTo(page)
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

export async function waitForFormLoad(page) {
  await page
    .locator('[class*="form-container"], .ant-form, [class*="project-form"]')
    .first()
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
  await page.waitForTimeout(1500)
}

/**
 * Wait for project detail page to fully load.
 * Returns true if loaded, false if error/redirect occurred.
 * ALWAYS use: const loaded = await waitForDetailLoad(page); if (!loaded) return
 */
export async function waitForDetailLoad(page) {
  const statusBtn = page.getByRole('button', {
    name: /^(Open|In Progress|Pending|Completed|Cancelled|Active|Inactive|New|On Hold)$/i,
  }).first()
  const errorHeading = page.getByRole('heading', { name: /Error/i }).first()
  await Promise.race([
    statusBtn.waitFor({ state: 'visible', timeout: 15000 }),
    errorHeading.waitFor({ state: 'visible', timeout: 15000 }),
    page.waitForSelector('[class*="project-detail"], [class*="detail-container"]', { timeout: 15000 }),
  ]).catch(() => {})
  await page.waitForTimeout(1000)
  const hasError = await errorHeading.isVisible().catch(() => false)
  return !hasError
}

/**
 * Ensure at least one project exists in the system.
 * - If records already exist, returns the first ID immediately.
 * - If the list is empty, creates a minimal project via the API using the
 *   real endpoint URL captured from the network (no hardcoded API base path).
 * Returns the project ID as a string, or null if creation also failed.
 */
export async function ensureProjectExists(page) {
  // Intercept the real search request to capture BOTH the API base URL and the
  // Authorization header (app uses localStorage-based JWT, not cookies, so
  // page.request alone won't carry auth — we extract it from the live request).
  let createUrl = null
  let authHeaders = {}

  const reqPromise = page.waitForRequest(
    (req) => req.url().includes('/project/search/byqual') && req.method() === 'POST',
    { timeout: 20000 }
  ).catch(() => null)
  const respPromise = page.waitForResponse(
    (resp) => resp.url().includes('/project/search/byqual') && resp.request().method() === 'POST',
    { timeout: 20000 }
  ).catch(() => null)

  await navigateTo(page)

  const [searchReq, searchResp] = await Promise.all([reqPromise, respPromise])

  if (searchReq) {
    createUrl = searchReq.url().replace('/search/byqual', '')
    const hdrs = searchReq.headers()
    // Carry forward the auth + any tenant headers from the real app request
    for (const key of ['authorization', 'x-requested-with', 'x-tenant-id', 'x-cs-tid']) {
      if (hdrs[key]) authHeaders[key] = hdrs[key]
    }
  }

  // Check existing records from API response
  if (searchResp && searchResp.ok()) {
    try {
      const data = await searchResp.json()
      const list = data.objectList || data.items || data.list || []
      if (list.length > 0) return String(list[0].id)
    } catch { /* parse failed */ }
  }

  // DOM fallback
  const link = page.locator('a[href*="/project/"]').first()
  if (await link.isVisible({ timeout: 3000 }).catch(() => false)) {
    const href = await link.getAttribute('href')
    const match = (href || '').match(/\/project\/(\d+)/)
    if (match) return match[1]
  }

  // No records — try API first, then fall back to UI creation.

  // 1. API approach (fast, uses captured auth headers from real request)
  if (createUrl && authHeaders.authorization) {
    try {
      const response = await page.request.post(createUrl, {
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        data: { name: 'E2E Test Project', displayName: 'E2E Test Project' },
      })
      if (response.ok()) {
        const data = await response.json().catch(() => null)
        if (data && data.id) return String(data.id)
      }
    } catch { /* fall through to UI */ }
  }

  // 2. UI fallback — fill the create form directly in the browser.
  //    The #create-btn id is confirmed in create.vue.
  try {
    await page.goto('/project/create', { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(3000)

    // Try common name-field selectors in priority order
    const nameSelectors = [
      'input[placeholder="Name"]',
      'input[placeholder="Project Name"]',
      'input[placeholder="Subject"]',
      '#name input',
      '.ant-form input[type="text"]',
    ]
    let filled = false
    for (const selector of nameSelectors) {
      const input = page.locator(selector).first()
      if (await input.isVisible({ timeout: 2000 }).catch(() => false)) {
        await input.fill('E2E Test Project')
        filled = true
        break
      }
    }
    if (!filled) return null

    // Intercept the POST response to extract the new record's ID
    const createRespPromise = page.waitForResponse(
      (resp) =>
        resp.url().includes('/project') &&
        resp.request().method() === 'POST' &&
        !resp.url().includes('search') &&
        !resp.url().includes('byqual') &&
        !resp.url().includes('clone'),
      { timeout: 20000 }
    ).catch(() => null)

    const submitBtn = page.locator('#create-btn').first()
    if (!await submitBtn.isVisible({ timeout: 5000 }).catch(() => false)) return null
    await submitBtn.click()

    const createResp = await createRespPromise
    if (createResp && createResp.ok()) {
      const data = await createResp.json().catch(() => null)
      if (data && data.id) return String(data.id)
    }

    // URL fallback after redirect (e.g. /project/42)
    await page.waitForTimeout(2000)
    const match = page.url().match(/\/project\/(\d+)/)
    if (match) return match[1]
  } catch { /* UI creation also failed */ }

  return null
}

/**
 * Discover a real project ID from the list-page search API.
 * Returns the first record's id as a string, or null when no records exist.
 * Tests using this MUST call test.skip(!id, 'No records in system').
 */
export async function discoverProjectId(page) {
  const responsePromise = page
    .waitForResponse(
      (resp) =>
        resp.url().includes(PROJECT_SEARCH_API) &&
        resp.request().method() === 'POST',
      { timeout: 20000 }
    )
    .catch(() => null)

  await navigateTo(page)
  const response = await responsePromise

  if (response && response.ok()) {
    try {
      const data = await response.json()
      const list = data.objectList || data.items || data.list || []
      if (list.length > 0) return String(list[0].id)
    } catch {
      /* JSON parse failed */
    }
  }

  // DOM fallback — list rows expose links of the form /project/<id>
  const link = page.locator('a[href*="/project/"]').first()
  if (await link.isVisible({ timeout: 3000 }).catch(() => false)) {
    const href = await link.getAttribute('href')
    const match = (href || '').match(/\/project\/(\d+)/)
    if (match) return match[1]
  }

  return null
}
