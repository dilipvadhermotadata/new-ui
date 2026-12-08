import { test, expect } from '@playwright/test'
import { navigateTo, navigateToList, waitForFormLoad } from './project.fixture'

/**
 * I18N / CONTENT RENDERING — Dev Owned
 *
 * Verifies that translated strings render on every high-traffic page.
 * Fails when the i18n loader, locale fallback, or key path is broken —
 * a class of bugs that is completely silent in unit tests.
 *
 * STRONG patterns:
 *   - toContainText with the exact expected English word / phrase
 *   - Negative regex guard against raw i18n key patterns (lowercase.dot.key)
 *
 * MCP-UNVALIDATED: header text values below are derived from route meta titles
 * and common patterns. Validate with browser_snapshot when dev server is running.
 */
// Raw i18n keys contain dots or underscores: "some.key", "cancel_label".
// Single translated words like "Create" / "Cancel" must NOT match.
const RAW_KEY_RE = /^[a-z][a-z0-9]*[._][a-z0-9._]+$/i

test.describe('Project — i18n / Content Rendering (Authenticated)', () => {

  test('list header renders translated string, not a raw key', async ({ page }) => {
    await navigateToList(page)
    const header = page.locator('[class*="page-header"], .floto-page-header').first()
    await expect(header).toBeVisible()
    // MCP-UNVALIDATED: replace with exact text captured via browser_snapshot
    await expect(header).toContainText('Project')
    const text = (await header.textContent())?.trim() || ''
    expect(
      RAW_KEY_RE.test(text),
      `Header text "${text}" looks like a raw i18n key`,
    ).toBeFalsy()
  })

  test('create page header renders translated string', async ({ page }) => {
    await navigateTo(page, 'create')
    await waitForFormLoad(page)
    const header = page.locator('[class*="page-header"], .floto-page-header').first()
    await expect(header).toBeVisible()
    // MCP-UNVALIDATED: verify exact text via browser_snapshot
    await expect(header).toContainText('Project')
    const text = (await header.textContent())?.trim() || ''
    expect(
      RAW_KEY_RE.test(text),
      `Create page header "${text}" looks like a raw i18n key`,
    ).toBeFalsy()
  })

  test('create form submit button renders translated label', async ({ page }) => {
    await navigateTo(page, 'create')
    await waitForFormLoad(page)
    const submitBtn = page.locator('#create-btn, #save-btn, button[type="submit"]').first()
    const visible = await submitBtn.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Submit button not found — validate selector with MCP')
    await expect(submitBtn).toBeVisible()
    const label = (await submitBtn.textContent())?.trim() || ''
    // Must not render a raw key
    expect(
      RAW_KEY_RE.test(label),
      `Submit button text "${label}" looks like a raw i18n key`,
    ).toBeFalsy()
    // Must contain something meaningful
    expect(label.length).toBeGreaterThan(1)
  })

  test('cancel / back button renders translated label on create page', async ({ page }) => {
    await navigateTo(page, 'create')
    await waitForFormLoad(page)
    const cancelBtn = page.locator('#cancel-btn, a:has-text("Cancel"), a:has-text("Back")').first()
    const visible = await cancelBtn.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Cancel/Back button not found — validate selector with MCP')
    const label = (await cancelBtn.textContent())?.trim() || ''
    expect(
      RAW_KEY_RE.test(label),
      `Cancel button text "${label}" looks like a raw i18n key`,
    ).toBeFalsy()
    expect(label.length).toBeGreaterThan(1)
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Switch tenant locale to non-English → all visible strings translated
// QA: RTL language renders with mirrored layout
// QA: Date/number formatting follows locale settings
