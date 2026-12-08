import { test, expect } from '@playwright/test'
import {
  navigateTo,
  navigateToList,
  waitForFormLoad,
  skipIfGated,
} from './registry-template.fixture'

/**
 * I18N / CONTENT RENDERING — Dev Owned
 *
 * An SPA must never render raw translation keys to users. If the i18n loader,
 * locale fallback, or key path breaks, this class of bugs is silent in unit
 * tests but visible to users. These tests pin high-traffic labels to their
 * resolved English fragments AND add a negative guard against key-like strings.
 */
const RAW_KEY_RE = /^[a-z][a-z0-9_.-]+$/

test.describe('Registry Template — i18n / Content Rendering (Authenticated)', () => {
  // License-gated — skip cleanly when the module 404s for this account.
  test.beforeEach(async ({ page }) => {
    await skipIfGated(test, page)
  })

  test('list-page Add button renders a translated label, not a raw key', async ({
    page,
  }) => {
    await navigateToList(page)
    // list.vue:32 — `tc('add_registry_template')` → "Add Registry Template".
    const addBtn = page.locator('#add-registry-template-btn')
    await expect(addBtn).toBeVisible()
    const text = (await addBtn.textContent())?.trim() || ''
    expect(
      RAW_KEY_RE.test(text),
      `Add-button label "${text}" looks like a raw i18n key`
    ).toBeFalsy()
    // STRONG: English resolution contains "Registry".
    expect(text).toMatch(/Registry/i)
  })

  test('list-page search box placeholder is translated', async ({ page }) => {
    await navigateToList(page)
    // list.vue:18 — `:placeholder="tc('search')"` → "Search".
    const searchInput = page.locator('#search-box input').first()
    await expect(searchInput).toBeVisible()
    const placeholder = (await searchInput.getAttribute('placeholder')) || ''
    expect(
      RAW_KEY_RE.test(placeholder),
      `Search placeholder "${placeholder}" looks like a raw key`
    ).toBeFalsy()
    expect(placeholder.toLowerCase()).toContain('search')
  })

  test('create-page header renders a translated string, not a raw key', async ({
    page,
  }) => {
    await navigateTo(page, 'create')
    await waitForFormLoad(page)
    // create.vue:11 — `:title="tc('add_registry_template')"` →
    // "Add Registry Template".
    const header = page.locator('.page-header').first()
    await expect(header).toBeVisible()
    await expect(header).toContainText(/Registry/i)
    const text = (await header.textContent())?.trim() || ''
    expect(
      RAW_KEY_RE.test(text),
      `Header text "${text}" looks like a raw i18n key`
    ).toBeFalsy()
  })

  test('create-form Name field label/placeholder is translated', async ({
    page,
  }) => {
    await navigateTo(page, 'create')
    await waitForFormLoad(page)
    // registry-template-form.vue:14 — `:placeholder="tc('name')"` → "Name".
    const nameInput = page.locator('#name-input input').first()
    await expect(nameInput).toBeVisible()
    const placeholder = (await nameInput.getAttribute('placeholder')) || ''
    expect(
      RAW_KEY_RE.test(placeholder),
      `Name placeholder "${placeholder}" looks like a raw key`
    ).toBeFalsy()
    expect(placeholder.toLowerCase()).toContain('name')
  })

  test('create-page Add / Cancel buttons render translated labels', async ({
    page,
  }) => {
    await navigateTo(page, 'create')
    await waitForFormLoad(page)
    // create.vue:17 `tc('add')` → "Add"; create.vue:19 `t('cancel')` → "Cancel".
    const addBtn = page.getByRole('button', { name: /^Add$/ }).first()
    const cancelBtn = page.getByRole('link', { name: /^Cancel$/ }).first()
    await expect(addBtn).toBeVisible()
    await expect(cancelBtn).toBeVisible()
    const addText = (await addBtn.textContent())?.trim() || ''
    const cancelText = (await cancelBtn.textContent())?.trim() || ''
    expect(RAW_KEY_RE.test(addText), `Add label "${addText}" is a raw key`).toBeFalsy()
    expect(
      RAW_KEY_RE.test(cancelText),
      `Cancel label "${cancelText}" is a raw key`
    ).toBeFalsy()
    expect(cancelText.toLowerCase()).toContain('cancel')
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Switch tenant locale to non-English → all visible strings translated
// QA: Registry-item column labels (key, value, type) translate consistently
// QA: Delete confirmation message renders the translated resource name
