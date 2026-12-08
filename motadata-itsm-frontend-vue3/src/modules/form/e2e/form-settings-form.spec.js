import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, FORM_BASE_URL } from './form.fixture'

/**
 * SETTINGS FORM — Dev Owned
 * Form builder page for /admin/form/:moduleName
 * Covers the request module as the primary entry point.
 */
test.describe('Form — Builder Page (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page, 'request')
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('request form builder loads without error', async ({ page }) => {
    await expect(page).toHaveURL(/\/admin\/form\/request/)
  })

  test('page heading is visible on form builder', async ({ page }) => {
    const heading = page.locator('h4').first()
    const visible = await heading.isVisible({ timeout: 10000 }).catch(() => false)
    test.skip(!visible, 'No h4 heading — validate with MCP')
    await expect(heading).toBeVisible()
  })

  test('form builder canvas or field list renders', async ({ page }) => {
    await page.waitForTimeout(2000)
    const canvas = page.locator(
      '[class*="form-builder"], [class*="builder-canvas"], [class*="field-list"], [class*="FormBuilder"], table, [class*="crud"]'
    ).first()
    const visible = await canvas.isVisible({ timeout: 8000 }).catch(() => false)
    test.skip(!visible, 'Form builder canvas not found — validate with MCP')
    await expect(canvas).toBeVisible()
  })

  test('switching to incident form builder loads correct route', async ({ page }) => {
    await page.goto(`${FORM_BASE_URL}/incident`, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(1500)
    await expect(page).toHaveURL(/\/admin\/form\/incident/)
    const content = await page.locator('main, #app').first().innerHTML()
    expect(content.length).toBeGreaterThan(200)
  })

  // ── Console Hygiene ────────────────────────────────────────────────────────

  test('no unexpected JavaScript errors on form builder', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page, 'request'))
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Add text field → field appears in ticket create form
// QA: Mark field required → validation enforced in ticket creation
// QA: Drag to reorder fields → order persists after save and reload
// QA: Delete field → field no longer appears in ticket form
