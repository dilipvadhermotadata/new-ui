import { test, expect } from '@playwright/test'
import { navigateToList, navigateToCreate, waitForFormLoad } from './cmdb.fixture'

/**
 * I18N / CONTENT RENDERING — Dev Owned
 *
 * An SPA must never render raw translation keys to users. If the i18n loader,
 * locale fallback, or key path breaks, the bug is silent in unit tests but
 * visible to users. These tests pin high-traffic CMDB labels to their resolved
 * English text AND guard against key-like strings.
 *
 * Source keys (resolved at runtime by the backend-served locale bundle):
 *   list header  → tc('cmdb')   → "CMDB"
 *   create header→ t('add_ci')  → "Add CI"
 *   #add-btn     → t('add')     → "Add"
 *   #cancel-btn  → t('cancel')  → "Cancel"
 *
 * ⚠️ MCP-UNVALIDATED — locale bundle is not in the repo (served by backend), so
 *    exact strings are inferred from source. The raw-key negative assertions are
 *    the load-bearing guards; positive text checks are intentionally lenient.
 */
const RAW_KEY_RE = /^[a-z][a-z0-9_.-]+$/i

test.describe('CMDB — i18n / Content Rendering (Authenticated)', () => {

  test('list header renders a translated string, not a raw key', async ({ page }) => {
    await navigateToList(page)
    const header = page.locator('.floto-page-header, [class*="page-header"]').first()
    await expect(header).toBeVisible()
    const text = (await header.textContent())?.trim() || ''
    // STRONG negative — header must not look like a raw i18n key…
    expect(
      RAW_KEY_RE.test(text),
      `List header "${text}" looks like a raw i18n key`
    ).toBeFalsy()
    // …and must not leak the literal key.
    expect(text).not.toContain('cmdb')
  })

  test('create page header + buttons render translated strings', async ({ page }) => {
    await navigateToCreate(page)
    await waitForFormLoad(page)
    const header = page.locator('.floto-page-header, [class*="page-header"]').first()
    await expect(header).toContainText(/Add CI|Create CI/i)
    await expect(page.locator('#add-btn')).toHaveText(/^\s*Add\s*$/i)
    await expect(page.locator('#cancel-btn')).toHaveText(/^\s*Cancel\s*$/i)
  })

  test('create header does not leak raw i18n keys', async ({ page }) => {
    await navigateToCreate(page)
    await waitForFormLoad(page)
    const header = page.locator('.floto-page-header, [class*="page-header"]').first()
    const text = (await header.textContent())?.trim() || ''
    expect(text).not.toContain('add_ci')
    expect(RAW_KEY_RE.test(text), `Create header "${text}" looks like a raw key`).toBeFalsy()
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Switch tenant locale to non-English → all visible CMDB strings translated
// QA: CI-type names render translated where applicable
// QA: Number / currency / date formatting in CI detail follows locale
