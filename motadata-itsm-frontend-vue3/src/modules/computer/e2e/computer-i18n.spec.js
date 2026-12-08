import { test, expect } from '@playwright/test'
import { navigateToList } from './computer.fixture'

/**
 * I18N / CONTENT RENDERING — Dev Owned
 *
 * An SPA must never render raw translation keys to users. If the i18n loader,
 * locale fallback, or key path breaks, this class of bugs is silent in unit
 * tests but visible to users. These tests pin high-traffic labels to their
 * resolved English fragments AND add a negative guard against key-like strings.
 */
const RAW_KEY_RE = /^[a-z][a-z0-9_.-]+$/

test.describe('Computer — i18n / Content Rendering (Authenticated)', () => {
  test('list-page header renders a translated string, not a raw key', async ({
    page,
  }) => {
    await navigateToList(page)
    // FlotoPageHeader title in list.vue:28 comes from `tc('endpoint', 2)` →
    // resolved English contains "Endpoint".
    const header = page.locator('.page-header').first()
    await expect(header).toBeVisible()
    await expect(header).toContainText(/Endpoint/i)
    const text = (await header.textContent())?.trim() || ''
    expect(
      RAW_KEY_RE.test(text),
      `Header text "${text}" looks like a raw i18n key`
    ).toBeFalsy()
  })

  test('list-page search bar placeholder is translated', async ({ page }) => {
    await navigateToList(page)
    const searchInput = page
      .locator('input[placeholder="Select field to search..."]')
      .first()
    await expect(searchInput).toBeVisible()
    const placeholder = (await searchInput.getAttribute('placeholder')) || ''
    expect(
      RAW_KEY_RE.test(placeholder),
      `Search placeholder "${placeholder}" looks like a raw key`
    ).toBeFalsy()
    expect(placeholder.toLowerCase()).toContain('search')
  })

  test('refresh toolbar control is present (icon button renders)', async ({
    page,
  }) => {
    await navigateToList(page)
    // list.vue:117 — `<MIcon id="refresh-btn" name="sync">`. Its presence
    // confirms the toolbar painted.
    await expect(page.locator('#refresh-btn')).toBeVisible()
  })

  test('saved-search selector renders without leaking a raw key', async ({
    page,
  }) => {
    await navigateToList(page)
    const selector = page.locator('.floto-search-selector').first()
    await expect(selector).toBeVisible()
    const text = (await selector.textContent())?.trim() || ''
    if (text.length > 0) {
      expect(
        RAW_KEY_RE.test(text),
        `Saved-search selector text "${text}" looks like a raw i18n key`
      ).toBeFalsy()
    }
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Switch tenant locale to non-English → all visible strings translated
// QA: Endpoint column labels (host, IP, OS, architecture, health) translate consistently
// QA: Detail tab labels (Vulnerabilities, Patches, Installation, Note) translate consistently
