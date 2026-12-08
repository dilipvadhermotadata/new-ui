import { test, expect } from '@playwright/test'
import { navigateTo, waitForFormLoad } from './ticket.fixture'

/**
 * I18N / CONTENT RENDERING — Dev Owned (ticket type: change)
 *
 * Pin high-traffic labels to their MCP-captured English text + guard against
 * raw i18n keys leaking to users.
 */
const TYPE = 'change'
const RAW_KEY_RE = /^[a-z][a-z0-9_.-]+$/

test.describe('Ticket Change — i18n / Content Rendering (Authenticated)', () => {

  test('list header renders translated string, not a raw key', async ({ page }) => {
    await navigateTo(page, undefined, TYPE)
    const header = page.locator('.floto-page-header, [class*="page-header"]').first()
    await expect(header).toBeVisible()
    // MCP-captured list header = "Changes"
    await expect(header).toContainText('Changes')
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
    // MCP-captured create header = "Create Change"
    await expect(header).toContainText('Create')
    await expect(page.locator('#create-btn')).toHaveText(/^\s*Create\s*$/)
    await expect(page.locator('#cancel-btn')).toHaveText(/^\s*Cancel\s*$/)
  })

  test('list column headers render translated labels', async ({ page }) => {
    await navigateTo(page, undefined, TYPE)
    // MCP-captured columns include change-specific ones.
    await expect(page.locator('th, thead').filter({ hasText: 'Subject' }).first()).toBeVisible()
    await expect(page.locator('th, thead').filter({ hasText: 'Change Type' }).first()).toBeVisible()
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Non-English locale → all change strings translated
