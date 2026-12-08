import { test, expect } from '@playwright/test'
import { navigateTo, waitForFormLoad } from './ticket.fixture'

/**
 * I18N / CONTENT RENDERING — Dev Owned (ticket type: release)
 */
const TYPE = 'release'
const RAW_KEY_RE = /^[a-z][a-z0-9_.-]+$/

test.describe('Ticket Release — i18n / Content Rendering (Authenticated)', () => {

  test('list header renders translated string, not a raw key', async ({ page }) => {
    await navigateTo(page, undefined, TYPE)
    const header = page.locator('.floto-page-header, [class*="page-header"]').first()
    await expect(header).toBeVisible()
    // MCP-captured list header = "Releases"
    await expect(header).toContainText('Releases')
    const text = (await header.textContent())?.trim() || ''
    expect(
      RAW_KEY_RE.test(text),
      `Header text "${text}" looks like a raw i18n key`
    ).toBeFalsy()
  })

  test('create page header + buttons render translated strings', async ({ page }) => {
    await navigateTo(page, 'create', TYPE)
    await waitForFormLoad(page)
    const header = page.locator('.floto-page-header, [class*="page-header"]').first()
    // MCP-captured create header = "Create Release"
    await expect(header).toContainText('Create')
    await expect(page.locator('#create-btn')).toHaveText(/^\s*Create\s*$/)
    await expect(page.locator('#cancel-btn')).toHaveText(/^\s*Cancel\s*$/)
  })

  test('list column headers render translated labels', async ({ page }) => {
    await navigateTo(page, undefined, TYPE)
    await expect(page.locator('th, thead').filter({ hasText: 'Subject' }).first()).toBeVisible()
    await expect(page.locator('th, thead').filter({ hasText: 'Release Type' }).first()).toBeVisible()
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Non-English locale → all release strings translated
