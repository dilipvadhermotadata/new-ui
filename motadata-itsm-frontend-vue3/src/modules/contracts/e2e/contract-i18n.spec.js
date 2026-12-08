import { test, expect } from '@playwright/test'
import { navigateTo } from './contracts.fixture'

/**
 * I18N / CONTENT RENDERING — Dev Owned
 *
 * An SPA must never render raw translation keys to users. If the i18n loader,
 * locale fallback, or key path breaks, the bug is silent in unit tests but
 * visible to users. These tests pin high-traffic labels to their resolved
 * English text AND guard against key-like strings leaking into the DOM.
 *
 * Source-derived expectations (src/modules/contracts/views/*.vue):
 *   list.vue   header  = tc('contract', 2)     → "Contracts"
 *   list.vue   button  = t('refresh')          → "Refresh" (aria-label + label)
 *   list.vue   button  = t('import_contract')  → "Import Contract"
 *   create.vue header  = t('create_contract')  → "Create Contract"
 *   create.vue #create-btn = t('create')       → "Create"
 *   create.vue #cancel-btn = t('cancel')       → "Cancel"
 *
 * ⚠️ MCP-UNVALIDATED — dev server was down; selectors and resolved English
 * text are derived from source, not a live browser snapshot. Verify exact
 * casing against a running instance before treating failures as real.
 */

// A bare i18n key looks like `create_contract` / `contracts-module.foo` —
// lowercase, snake/dot/dash separated, no spaces. Real labels contain spaces
// or capitalised words, so this regex flags un-translated keys leaking through.
const RAW_KEY_RE = /^[a-z][a-z0-9_.-]+$/

test.describe('Contracts — i18n / Content Rendering (Authenticated)', () => {
  test('list header renders translated string, not a raw key', async ({ page }) => {
    await navigateTo(page, '')
    const header = page.locator('.floto-page-header, [class*="page-header"]').first()
    await expect(header).toBeVisible()
    // STRONG positive — tc('contract', 2) → "Contract(s)"
    await expect(header).toContainText(/Contract/i)
    // STRONG negative — header text must not look like a raw i18n key
    const text = (await header.textContent())?.trim() || ''
    expect(
      RAW_KEY_RE.test(text),
      `List header "${text}" looks like a raw i18n key`
    ).toBeFalsy()
    expect(text).not.toContain('contracts-module')
  })

  test('list refresh control renders translated label, not a raw key', async ({ page }) => {
    await navigateTo(page, '')
    // aria-label is bound to t('refresh') in list.vue
    const refresh = page.locator('[aria-label="Refresh"], button:has-text("Refresh")').first()
    if (await refresh.isVisible().catch(() => false)) {
      const label = (await refresh.getAttribute('aria-label')) || (await refresh.textContent()) || ''
      expect(label).not.toBe('refresh')
      expect(RAW_KEY_RE.test(label.trim()), `Refresh label "${label}" looks like a raw key`).toBeFalsy()
    }
  })

  test('list import control renders translated label, not a raw key', async ({ page }) => {
    await navigateTo(page, '')
    // aria-label / label bound to t('import_contract') in list.vue
    const importBtn = page
      .locator('[aria-label="Import Contract"], button:has-text("Import Contract"), [aria-label*="import" i]')
      .first()
    if (await importBtn.isVisible().catch(() => false)) {
      const label =
        (await importBtn.getAttribute('aria-label')) || (await importBtn.textContent()) || ''
      expect(label).not.toContain('import_contract')
      expect(RAW_KEY_RE.test(label.trim()), `Import label "${label}" looks like a raw key`).toBeFalsy()
    }
  })

  test('list page body contains no leaked contract i18n keys', async ({ page }) => {
    await navigateTo(page, '')
    await page.waitForTimeout(3000)
    const bodyText = (await page.locator('#app').textContent()) || ''
    // Known keys used across the contract list — none must render literally
    for (const key of ['create_contract', 'import_contract', 'contracts-module']) {
      expect(bodyText, `Raw i18n key "${key}" leaked into the rendered list`).not.toContain(key)
    }
  })

  test('create page header renders translated string, not a raw key', async ({ page }) => {
    await navigateTo(page, 'create')
    const header = page.locator('.floto-page-header, [class*="page-header"]').first()
    if (await header.isVisible().catch(() => false)) {
      // STRONG positive — t('create_contract') → "Create Contract"
      await expect(header).toContainText(/Create Contract/i)
      const text = (await header.textContent())?.trim() || ''
      expect(text).not.toContain('create_contract')
      expect(RAW_KEY_RE.test(text), `Create header "${text}" looks like a raw key`).toBeFalsy()
    }
  })

  test('create submit button renders translated "Create" label', async ({ page }) => {
    await navigateTo(page, 'create')
    const createBtn = page.locator('#create-btn')
    if (await createBtn.isVisible().catch(() => false)) {
      // t('create') → "Create"
      await expect(createBtn).toHaveText(/^\s*Create\s*$/i)
      const text = (await createBtn.textContent())?.trim() || ''
      expect(text).not.toBe('create')
    }
  })

  test('create cancel button renders translated "Cancel" label', async ({ page }) => {
    await navigateTo(page, 'create')
    const cancelBtn = page.locator('#cancel-btn')
    if (await cancelBtn.isVisible().catch(() => false)) {
      // t('cancel') → "Cancel"
      await expect(cancelBtn).toHaveText(/^\s*Cancel\s*$/i)
      const text = (await cancelBtn.textContent())?.trim() || ''
      expect(text).not.toBe('cancel')
    }
  })

  test('create page body contains no leaked contract i18n keys', async ({ page }) => {
    await navigateTo(page, 'create')
    await page.waitForTimeout(2000)
    const bodyText = (await page.locator('#app').textContent()) || ''
    for (const key of ['create_contract', 'contracts-module']) {
      expect(bodyText, `Raw i18n key "${key}" leaked into the create form`).not.toContain(key)
    }
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Switch tenant locale to Polish/non-English → all visible strings translated
// QA: RTL languages render with mirrored layout
// QA: Number / currency / date formatting for contract cost follows locale
