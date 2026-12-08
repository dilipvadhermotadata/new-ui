import { test, expect } from '@playwright/test'
import { navigateTo, ROUTES } from './patch-management.fixture'

/**
 * API INTEGRATION SPEC — Dev Owned
 *
 * Proves the backend contract is still wired: the page-load API call for each
 * data-driven Settings surface FIRES and returns 200. This is the "does the
 * wire still exist" check — NOT data correctness (that's QA).
 *
 * Endpoints below were captured live via Playwright MCP against the QA server,
 * filtered to each page's own request (app-shell calls like /group/list and
 * /technician/list fire on every route and are deliberately NOT asserted here).
 *
 *   system-health-settings → GET  /api/systemHealthPolicy
 *                            (getSystemHealthSettingsApi, patch-management-api.js:295)
 *   deployment-policy      → POST /api/deploymentpolicy/search/byqual
 *                            (list.vue page-load search)
 */
test.describe('Patch Management — API Integration (Authenticated)', () => {
  test.describe.configure({ timeout: 180_000 })

  test('system-health-settings fires GET /systemHealthPolicy and returns 200', async ({
    page,
  }) => {
    const responsePromise = page
      .waitForResponse(
        (resp) =>
          resp.url().includes('/api/systemHealthPolicy') &&
          resp.request().method() === 'GET',
        { timeout: 20000 }
      )
      .catch(() => null)

    await navigateTo(page, ROUTES.SYSTEM_HEALTH_SETTINGS)
    const response = await responsePromise
    // STRONG: the page-load API must fire AND succeed.
    expect(response).not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  test('deployment-policy fires POST /deploymentpolicy/search and returns 200', async ({
    page,
  }) => {
    const responsePromise = page
      .waitForResponse(
        (resp) =>
          resp.url().includes('/api/deploymentpolicy/search') &&
          resp.request().method() === 'POST',
        { timeout: 20000 }
      )
      .catch(() => null)

    await navigateTo(page, ROUTES.DEPLOYMENT_POLICY)
    const response = await responsePromise
    // STRONG: the list-page search call must fire AND succeed.
    expect(response).not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: systemHealthPolicy response values populate the read-only severity rows
// QA: deploymentpolicy/search response rows render in the list with correct count
// QA: pagination (offset/size) on deploymentpolicy/search returns the next page
