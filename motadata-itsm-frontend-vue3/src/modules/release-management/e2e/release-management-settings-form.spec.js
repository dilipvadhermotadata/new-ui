import { test, expect } from '@playwright/test'
import {
  navigateTo,
  pageHeader,
  assertNoJsErrors,
  ROUTES,
  ALL_ROUTES,
  PAGE_HEADERS,
  PAGE_API,
} from './release-management.fixture'

/**
 * SETTINGS-LIST TESTS — Dev Owned (release-management admin settings)
 *
 * Three uniform "type list" config pages. Per page we assert: the translated
 * header and a successful page-load search API.
 * NOTE: unlike change-management, these pages expose NO "Add" button (verified
 * live — only per-row Edit on existing types), so we don't assert one.
 * Read-only — nothing is mutated. Row/add/edit/delete behaviour is QA territory.
 */
test.describe('Release Management — Settings Lists (Authenticated)', () => {

  for (const route of ALL_ROUTES) {
    test(`"${route}" page header is visible with its translated title`, async ({ page }) => {
      await navigateTo(page, route)
      await expect(pageHeader(page)).toContainText(PAGE_HEADERS[route])
    })

    test(`"${route}" page-load search API fires and returns 200`, async ({ page }) => {
      const apiFragment = PAGE_API[route]
      const responsePromise = page.waitForResponse(
        (resp) => resp.url().includes(apiFragment) && resp.request().method() === 'POST',
        { timeout: 20000 }
      ).catch(() => null)
      await navigateTo(page, route)
      const response = await responsePromise
      expect(response, `No ${apiFragment} request fired`).not.toBeNull()
      expect(response.ok()).toBeTruthy()
    })
  }

  test('risk-type page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page, ROUTES.riskType))
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Add a type → it persists and appears in the release-create form dropdown
// QA: Edit / delete a type → list updates correctly
// QA: Default/system types cannot be deleted
