import { test, expect } from '@playwright/test'
import {
  navigateTo,
  navigateToList,
  waitForFormLoad,
  PAGE_HEADER,
  CREATE_HEADER,
  CANCEL_BTN_LABEL,
  CANCEL_BTN_ID,
} from './knowledge.fixture'

/**
 * I18N / CONTENT RENDERING — Dev Owned
 *
 * An SPA must never render raw translation keys to users. If the i18n loader,
 * locale fallback, or key path breaks, this whole class of bugs is silent in
 * unit tests but visible to users. These tests pin high-traffic labels to their
 * resolved English text AND add a negative guard against key-like strings.
 *
 * MCP-UNVALIDATED: expected English strings are derived from i18n keys and the
 * route meta titles in knowledge-routes.js ('Knowledge', 'Create Knowledge').
 * Confirm against a live browser.
 *
 * STRONG patterns:
 *   - toContainText with the EXACT expected English word
 *   - Negative regex match against the raw-key pattern (lowercase_with_underscores)
 */
const RAW_KEY_RE = /^[a-z][a-z0-9_.-]+$/i

test.describe('Knowledge — i18n / Content Rendering (Authenticated)', () => {

  test('list header renders translated string, not a raw key', async ({ page }) => {
    await navigateToList(page)
    const header = page.locator('.floto-page-header, [class*="page-header"]').first()
    await expect(header).toBeVisible()
    // STRONG positive — t('knowledge') resolves to "Knowledge".
    await expect(header).toContainText(PAGE_HEADER)
    // STRONG negative — header text must not look like a raw i18n key.
    const text = (await header.textContent())?.trim() || ''
    expect(
      RAW_KEY_RE.test(text),
      `Header text "${text}" looks like a raw i18n key`,
    ).toBeFalsy()
  })

  test('create page header renders translated title', async ({ page }) => {
    await navigateTo(page, 'create')
    await waitForFormLoad(page)
    const header = page.locator('.floto-page-header, [class*="page-header"]').first()
    // STRONG: t('create_knowledge') → "Create Knowledge".
    await expect(header).toContainText(CREATE_HEADER)
  })

  test('create form cancel button renders translated label', async ({ page }) => {
    await navigateTo(page, 'create')
    await waitForFormLoad(page)
    const cancelBtn = page.locator(CANCEL_BTN_ID).first()
    // STRONG: t('cancel') → "Cancel".
    await expect(cancelBtn).toContainText(CANCEL_BTN_LABEL)
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Switch tenant locale to non-English → all visible strings translated
// QA: RTL languages render with mirrored layout
// QA: Date / number formatting follows locale on read page
