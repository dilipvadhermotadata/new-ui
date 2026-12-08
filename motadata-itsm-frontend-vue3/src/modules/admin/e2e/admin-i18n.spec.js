import { test, expect } from '@playwright/test'
import { navigateTo, searchInput, moduleCards } from './admin.fixture'

/**
 * I18N / CONTENT RENDERING — Dev Owned
 *
 * An SPA must never render raw translation keys to users. If the i18n loader,
 * locale fallback, or key path breaks, this class of bugs is silent in unit
 * tests but visible to users. These tests pin high-traffic labels to their
 * resolved English fragments AND add a negative guard against key-like strings.
 */
const RAW_KEY_RE = /^[a-z][a-z0-9_.-]+$/

test.describe('Admin — i18n / Content Rendering (Authenticated)', () => {
  test('search input placeholder is translated, not a raw key', async ({
    page,
  }) => {
    await navigateTo(page)
    // admin-card-list-container.vue:12 — `:placeholder="$t('search')"` →
    // "Search".
    const input = searchInput(page)
    await expect(input).toBeVisible()
    const placeholder = (await input.getAttribute('placeholder')) || ''
    expect(
      RAW_KEY_RE.test(placeholder),
      `Search placeholder "${placeholder}" looks like a raw i18n key`
    ).toBeFalsy()
    expect(placeholder.toLowerCase()).toContain('search')
  })

  test('the first admin card heading renders a translated string', async ({
    page,
  }) => {
    await navigateTo(page)
    // Which cards render is license/account dependent (e.g. the pmg QA account
    // shows Supplier/Discovery/Purchase/Vulnerability/Knowledge Management but
    // NOT Automation). Anchor on the FIRST rendered card heading so the i18n
    // assertion is account-agnostic — module-card.vue:4-8 renders it in an <h4>.
    const heading = page.locator('.single-card h4').first()
    await expect(heading).toBeVisible({ timeout: 15000 })
    const text = (await heading.textContent())?.trim() || ''
    expect(
      text.length,
      'first admin card heading is empty'
    ).toBeGreaterThan(0)
    expect(
      RAW_KEY_RE.test(text),
      `Card heading "${text}" looks like a raw i18n key`
    ).toBeFalsy()
    // STRONG: a real card name contains a space or capitalised words, not a
    // dotted/underscored key — assert it reads like a translated label.
    expect(text).toMatch(/[A-Z][a-z]+/)
  })

  test('module card item labels are not raw i18n keys', async ({ page }) => {
    await navigateTo(page)
    const cards = moduleCards(page)
    await expect(cards.first()).toBeVisible({ timeout: 15000 })
    // Sample the first few card-item links and confirm none leak a raw key.
    const itemLinks = page.locator('.single-card .item')
    const count = Math.min(await itemLinks.count(), 5)
    expect(count).toBeGreaterThan(0)
    for (let i = 0; i < count; i++) {
      const text = (await itemLinks.nth(i).textContent())?.trim() || ''
      if (text.length === 0) continue
      expect(
        RAW_KEY_RE.test(text),
        `Card item label "${text}" looks like a raw i18n key`
      ).toBeFalsy()
    }
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Switch tenant locale to non-English → all card headings/items translated
// QA: Every module heading resolves to its module's canonical translated name
