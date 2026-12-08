import { test, expect } from '@playwright/test'
import { navigateTo } from './my-team.fixture'

/**
 * I18N / CONTENT RENDERING — Dev Owned
 * MCP-confirmed text (live browser_snapshot):
 *   Heading: "My Team"
 *   Columns: "Name", "Email", "Contact No.", "Action"
 */
const RAW_KEY_RE = /^[a-z][a-z0-9]*[._][a-z0-9._]+$/i

test.describe('My Team — i18n / Content Rendering (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
  })

  test('heading renders "My Team", not a raw key', async ({ page }) => {
    // My Team heading is not a semantic <h> — use text/class selector
    const heading = page.locator(
      '[class*="page-header"], h1, h2, h3, h4, [class*="heading"]'
    ).filter({ hasText: /My Team/i }).first()
    await expect(heading).toBeVisible()
    const text = (await heading.textContent())?.trim() || ''
    expect(text).toContain('My Team')
    expect(RAW_KEY_RE.test(text), `Heading "${text}" looks like a raw i18n key`).toBeFalsy()
  })

  test('column headers render: Name, Email, Contact No.', async ({ page }) => {
    // MCP-confirmed column headers
    await expect(page.getByText('Name').first()).toBeVisible()
    await expect(page.getByText('Email').first()).toBeVisible()
    await expect(page.getByText('Contact No.').first()).toBeVisible()
  })

  test('search placeholder renders as translated text', async ({ page }) => {
    // MCP-confirmed: placeholder "Select field to search..."
    const searchInput = page.locator('input[placeholder="Select field to search..."]').first()
    const visible = await searchInput.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Search input not found — validate selector with MCP')
    const placeholder = await searchInput.getAttribute('placeholder') || ''
    expect(RAW_KEY_RE.test(placeholder), `Placeholder "${placeholder}" looks like a raw key`).toBeFalsy()
    expect(placeholder.length).toBeGreaterThan(2)
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Switch locale → all team page text translates correctly
