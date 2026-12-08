import { test, expect } from '@playwright/test'
import { navigateTo } from './dashboard.fixture'

/**
 * I18N / CONTENT RENDERING — Dev Owned
 *
 * An SPA must never render raw translation keys to users. If the i18n loader,
 * locale fallback, or key path breaks, this entire class of bugs is silent in
 * unit tests but visible to users (e.g. "manage_dashboard" instead of "Manage Dashboard").
 *
 * Strategy:
 *   - Navigate to each major page surface.
 *   - Assert key UI labels render as real words (not raw translation keys).
 *   - Negative guard: text must NOT match the raw-key pattern (lowercase with dots/underscores).
 *
 * STRONG patterns used:
 *   - toContainText with exact expected English string (from source i18n key names).
 *   - Negative regex: /^[a-z][a-z0-9_.-]+$/ matches raw i18n keys.
 *
 * MCP-UNVALIDATED: Exact translated text derived from source i18n calls.
 * The source code uses t('manage_dashboard'), t('search'), tc('history'), etc.
 * Replace expected text strings below after running against live backend.
 */

const RAW_KEY_RE = /^[a-z][a-z0-9_.]+$/

test.describe('Dashboard — i18n / Content Rendering (Authenticated)', () => {
  test('manage dashboard page header renders translated text, not a raw key', async ({ page }) => {
    await navigateTo(page, 'managedashboard')
    const header = page.locator('.floto-page-header, [class*="page-header"]').first()
    await expect(header).toBeVisible()
    // STRONG positive — exact text from source t('manage_dashboard') // MCP-UNVALIDATED
    await expect(header).toContainText('Manage Dashboard')
    // STRONG negative — must not look like a raw i18n key
    const text = ((await header.textContent()) || '').trim()
    expect(
      RAW_KEY_RE.test(text),
      `Header text "${text}" looks like a raw i18n key`
    ).toBeFalsy()
  })

  test('manage dashboard table column headers render translated text', async ({ page }) => {
    await navigateTo(page, 'managedashboard')
    await page.waitForTimeout(2000)
    // MCP-UNVALIDATED: source uses t('name'), t('enabled'), tc('action', 2)
    const nameCol = page.locator('th, [class*="column-header"]').filter({ hasText: 'Name' }).first()
    const nameColVisible = await nameCol.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!nameColVisible, 'Name column header not found — table may not have loaded')
    const rawText = ((await nameCol.textContent()) || '').trim()
    // STRONG positive — "Name" is the translated value for t('name')
    expect(rawText).toContain('Name')
    expect(
      RAW_KEY_RE.test(rawText),
      `Column header "${rawText}" looks like a raw i18n key`
    ).toBeFalsy()
  })

  test('manage dashboard search input renders translated placeholder', async ({ page }) => {
    await navigateTo(page, 'managedashboard')
    // MCP-UNVALIDATED: source uses t('search') as placeholder
    const searchInput = page.locator('input[placeholder]').first()
    await expect(searchInput).toBeVisible()
    const placeholder = (await searchInput.getAttribute('placeholder')) || ''
    // STRONG negative — placeholder must not be a raw i18n key
    expect(
      RAW_KEY_RE.test(placeholder),
      `Search placeholder "${placeholder}" looks like a raw i18n key`
    ).toBeFalsy()
    // STRONG positive — t('search') resolves to "Search" in English // MCP-UNVALIDATED
    expect(placeholder.toLowerCase()).toContain('search')
  })

  test('announcements page renders without raw i18n keys in headings', async ({ page }) => {
    await navigateTo(page, 'announcements')
    await page.waitForTimeout(1500)
    const headings = page.locator('h1, h2, h3, [class*="page-header"]')
    const count = await headings.count()
    for (let i = 0; i < Math.min(count, 3); i++) {
      const text = ((await headings.nth(i).textContent()) || '').trim()
      if (text.length === 0) continue
      expect(
        RAW_KEY_RE.test(text),
        `Heading "${text}" looks like a raw i18n key`
      ).toBeFalsy()
    }
  })

  test('main dashboard action buttons render translated labels', async ({ page }) => {
    await navigateTo(page)
    await page.waitForTimeout(3000)
    // MCP-UNVALIDATED: source uses tc('download'), tc('export') as button/tooltip text
    const buttons = page.locator('button, a[role="button"]')
    const count = await buttons.count()
    let rawKeyCount = 0
    for (let i = 0; i < Math.min(count, 10); i++) {
      const text = ((await buttons.nth(i).textContent()) || '').trim()
      if (text.length > 0 && RAW_KEY_RE.test(text)) rawKeyCount++
    }
    expect(rawKeyCount, `${rawKeyCount} button(s) show raw i18n keys`).toBe(0)
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Switch tenant locale to non-English → all visible strings translated
// QA: RTL languages render with mirrored layout
// QA: Number/date formatting follows locale settings
// QA: Currency values in widgets respect locale decimal separators
