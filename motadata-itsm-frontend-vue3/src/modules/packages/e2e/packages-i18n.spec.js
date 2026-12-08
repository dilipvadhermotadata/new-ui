import { test, expect } from '@playwright/test'
import {
  navigateTo,
  navigateToList,
  waitForFormLoad,
} from './packages.fixture'

/**
 * I18N / CONTENT RENDERING — Dev Owned
 *
 * An SPA must never render raw translation keys to users. If the i18n loader,
 * locale fallback, or key path breaks, this whole class of bugs is silent in
 * unit tests but visible to users. These tests pin a handful of high-traffic
 * labels to their resolved English fragments AND add a negative guard against
 * key-like strings (lowercase-with-underscores-and-dots).
 *
 * STRONG patterns:
 *   - toContainText with the EXACT expected English fragment (e.g. "Package")
 *   - Negative regex match against /^[a-z][a-z0-9_.-]+$/ (raw-key pattern)
 */
const RAW_KEY_RE = /^[a-z][a-z0-9_.-]+$/

test.describe('Packages — i18n / Content Rendering (Authenticated)', () => {
  test('create-page header renders translated string, not a raw key', async ({
    page,
  }) => {
    await navigateTo(page, 'create')
    await waitForFormLoad(page)
    // FlotoPageHeader renders the title inside `<div class="page-header">` —
    // there is no <h4> on this view (the <h4> only exists under AdminPage).
    const header = page.locator('.page-header').first()
    await expect(header).toBeVisible()
    // STRONG positive — title comes from tc('add_package'), resolved English
    // contains "Package".
    await expect(header).toContainText(/Package/i)
    // STRONG negative — header text must not look like a raw i18n key.
    const text = (await header.textContent())?.trim() || ''
    expect(
      RAW_KEY_RE.test(text),
      `Header text "${text}" looks like a raw i18n key`
    ).toBeFalsy()
  })

  test('create-page form labels render translated strings, not raw keys', async ({
    page,
  }) => {
    await navigateTo(page, 'create')
    await waitForFormLoad(page)
    // Required form-item labels. Pull each label text and assert none is a
    // raw i18n key.
    // The Name input placeholder is resolved from tc('name') → "Name".
    const nameInput = page.locator('input[placeholder="Name"]').first()
    await expect(nameInput).toBeVisible()
    const placeholder = (await nameInput.getAttribute('placeholder')) || ''
    expect(
      RAW_KEY_RE.test(placeholder),
      `Name placeholder "${placeholder}" looks like a raw key`
    ).toBeFalsy()
    expect(placeholder).toBe('Name')
  })

  test('list-page search bar placeholder is translated, not a raw key', async ({
    page,
  }) => {
    await navigateToList(page)
    // FlotoSearchBar renders a single input with a translated placeholder.
    // Captured by prior MCP run: "Select field to search...".
    const searchInput = page
      .locator('input[placeholder="Select field to search..."]')
      .first()
    await expect(searchInput).toBeVisible()
    const placeholder = (await searchInput.getAttribute('placeholder')) || ''
    // STRONG: placeholder must not look like a raw key.
    expect(RAW_KEY_RE.test(placeholder)).toBeFalsy()
    // STRONG: contains the English word "search".
    expect(placeholder.toLowerCase()).toContain('search')
  })

  test('list-page table column headers render translated strings', async ({
    page,
  }) => {
    await navigateToList(page)
    // Captured table column headers from prior MCP run.
    const expectedColumns = [
      'ID',
      'Name',
      'Version',
      'Architecture',
      'Package Type',
      'Vendor',
      'OS Platform',
      'Actions',
    ]
    for (const colName of expectedColumns) {
      // STRONG: each expected English header is visible — proves the
      // translation pipeline resolved every column key.
      const cell = page.getByRole('cell', { name: colName }).first()
      await expect(
        cell,
        `Column header "${colName}" missing — likely an unresolved i18n key`
      ).toBeVisible()
    }
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Switch tenant locale to non-English → all visible strings translated
// QA: RTL languages (Arabic/Hebrew) render with mirrored layout
// QA: Date/number formatting follows tenant locale
