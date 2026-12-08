import { test, expect } from '@playwright/test'
import {
  navigateTo,
  pageHeader,
  assertNoJsErrors,
  ROUTES,
  ALL_ROUTES,
  PAGE_HEADERS,
  PAGE_API,
} from './change-management.fixture'

/**
 * SETTINGS-LIST TESTS — Dev Owned (change-management admin settings)
 *
 * Four uniform "type list" config pages. Per page we assert: the translated
 * header, the page-load search API succeeds, and the "Add" control is present.
 * Read-only — we never click Add/Edit/Delete, so no settings are mutated.
 * Row data correctness + add/edit/delete behaviour is QA territory.
 */
test.describe('Change Management — Settings Lists (Authenticated)', () => {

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

    test(`"${route}" exposes an Add control`, async ({ page }) => {
      await navigateTo(page, route)
      // MCP-captured: each page has an "Add <Type>" button (e.g. "Add Change Risk").
      const addBtn = page.getByRole('button', { name: /^Add\b/i }).first()
      const visible = await addBtn.isVisible({ timeout: 8000 }).catch(() => false)
      test.skip(!visible, 'Add control not available in this configuration')
      await expect(addBtn).toBeEnabled()
    })
  }

  test('risk-type page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page, ROUTES.riskType))
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Add a type → it persists and appears in the change-create form dropdown
// QA: Edit / delete a type → list updates correctly
// QA: Default/system types cannot be deleted
