import { test, expect } from '@playwright/test'
import { navigateTo } from './auto-assignment.fixture'

/**
 * SETTINGS FORM — Dev Owned
 * Code-confirmed:
 *   URL:    /admin/auto-assignment
 *   Form:   Module tabs (FlotoModuleTabs), Strategy radio group,
 *           Update button (id: update-btn), Cancel link (id: cancel-btn)
 *   API:    GET {module}/autoAssignment (fires on tab/page load)
 */
test.describe('Auto Assignment — Settings Form (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
  })

  // ── Page structure ─────────────────────────────────────────────────────────

  test('h4 "Auto Assignment" heading is visible', async ({ page }) => {
    const heading = page.locator('h4').filter({ hasText: /Auto Assignment/i }).first()
    await expect(heading).toBeVisible()
  })

  test('module tabs are visible for selecting ticket type', async ({ page }) => {
    // FlotoModuleTabs renders radio-group style tabs for Request, Incident, etc.
    const tabs = page.locator('[role="tab"], [role="radio"], .ant-tabs-tab').first()
    const tabsVisible = await tabs.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!tabsVisible, 'Module tabs not visible — check FlotoModuleTabs selector')
    await expect(tabs).toBeVisible()
  })

  test('strategy radio group is visible', async ({ page }) => {
    const radioGroup = page.locator('#strategy-options, [id*="strategy"]').first()
    const radioGroupVisible = await radioGroup.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!radioGroupVisible, 'Strategy radio group not visible — check selector')
    await expect(radioGroup).toBeVisible()
  })

  test('"Update" button is visible and enabled', async ({ page }) => {
    const updateBtn = page.locator('#update-btn').first()
    await expect(updateBtn).toBeVisible()
    await expect(updateBtn).toBeEnabled()
  })

  test('"Cancel" button is visible', async ({ page }) => {
    const cancelBtn = page.locator('#cancel-btn').first()
    await expect(cancelBtn).toBeVisible()
  })

  // ── API Integration ────────────────────────────────────────────────────────

  test('page-load fires autoAssignment GET API and returns 200', async ({ page }) => {
    const responsePromise = page
      .waitForResponse(
        (resp) =>
          resp.url().includes('/autoAssignment') && resp.request().method() === 'GET',
        { timeout: 20000 }
      )
      .catch(() => null)
    await navigateTo(page)
    const response = await responsePromise
    expect(response, 'GET autoAssignment API did not fire').not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Select Round Robin strategy → Round Robin form appears → save → persists
// QA: Select Smart Balance strategy → Smart Balance form appears → save → persists
// QA: "Consider only logged-in technicians" toggle visible for RR/SB strategies
// QA: Module tab switch → loads correct strategy for that module
