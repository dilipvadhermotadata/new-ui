import { test, expect } from '@playwright/test'
import { navigateToList, navigateToCreate, waitForFormLoad } from './asset.fixture'

/**
 * I18N / CONTENT RENDERING — Dev Owned
 *
 * An SPA must never render raw translation keys to users. If the i18n loader,
 * locale fallback, or key path breaks, the bug is silent in unit tests but
 * visible to users. These tests pin high-traffic labels to their resolved
 * English text AND guard against key-like strings.
 *
 * Expected strings (from en.json):
 *   asset_hardware (count 2) → "Hardware Assets"
 *   add_asset                → "Add Asset"
 *   add                      → "Add"
 *   cancel                   → "Cancel"
 *
 * ⚠️ MCP-UNVALIDATED — header text resolved from source, not a live snapshot.
 */
const RAW_KEY_RE = /^[a-z][a-z0-9_.-]+$/i

test.describe('Asset — i18n / Content Rendering (Authenticated)', () => {

  test('list header renders translated string, not a raw key', async ({ page }) => {
    await navigateToList(page)
    const header = page.locator('.floto-page-header, [class*="page-header"]').first()
    await expect(header).toBeVisible()
    // STRONG positive — "Hardware Asset(s)" from tc('asset_hardware', 2)
    await expect(header).toContainText(/Hardware Asset/i)
    // STRONG negative — header text must not look like a raw i18n key
    const text = (await header.textContent())?.trim() || ''
    expect(
      RAW_KEY_RE.test(text),
      `Header text "${text}" looks like a raw i18n key`
    ).toBeFalsy()
    // Specifically must not leak the raw key
    expect(text).not.toContain('asset_hardware')
  })

  test('create page header + buttons render translated strings', async ({ page }) => {
    await navigateToCreate(page)
    await waitForFormLoad(page)
    const header = page.locator('.floto-page-header, [class*="page-header"]').first()
    await expect(header).toContainText('Add Asset')
    await expect(page.locator('#add-btn')).toHaveText(/^\s*Add\s*$/i)
    await expect(page.locator('#cancel-btn')).toHaveText(/^\s*Cancel\s*$/i)
  })

  test('create header does not leak raw i18n keys', async ({ page }) => {
    await navigateToCreate(page)
    await waitForFormLoad(page)
    const header = page.locator('.floto-page-header, [class*="page-header"]').first()
    const text = (await header.textContent())?.trim() || ''
    expect(text).not.toContain('add_asset')
    expect(RAW_KEY_RE.test(text), `Create header "${text}" looks like a raw key`).toBeFalsy()
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Switch tenant locale to non-English → all visible strings translated
// QA: RTL languages render with mirrored layout
// QA: Number / currency / date formatting follows locale
