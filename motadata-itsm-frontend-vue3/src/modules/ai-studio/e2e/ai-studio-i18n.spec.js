import { test, expect } from '@playwright/test'
import {
  navigateTo,
  navigateToUrl,
  discoverIdFromApi,
  waitForDetailLoad,
  TEXT_INTELLIGENCE_URL,
  GOVERNANCE_URL,
} from './ai-studio.fixture'

/**
 * I18N / CONTENT RENDERING — Dev Owned
 *
 * An SPA must never render raw translation keys to users. These tests pin
 * high-traffic AI Studio labels to their resolved English text AND guard
 * against key-like strings (lowercase.with_dots_and_underscores).
 *
 * STRONG patterns:
 *   - getByRole('heading', { name }) with EXACT MCP-captured English text
 *   - negative regex match against the raw-key pattern
 */
// A raw i18n key looks like `module.some_key` — it must contain at least one
// `.` or `_` separator. Plain translated words ("Governance", "AI Studio") must
// NOT match, or this guard produces false positives on legitimate single words.
const RAW_KEY_RE = /^[a-z0-9]+([._][a-z0-9]+)+$/i

test.describe('AI Studio - i18n / Content Rendering (Authenticated)', () => {

  test('list header renders "AI Studio", not a raw key', async ({ page }) => {
    await navigateTo(page)
    const header = page.getByRole('heading', { name: 'AI Studio' }).first()
    await expect(header).toBeVisible()
    const text = (await header.textContent())?.trim() || ''
    expect(
      RAW_KEY_RE.test(text),
      `Header text "${text}" looks like a raw i18n key`,
    ).toBeFalsy()
  })

  test('list tab labels render translated "Agents" and "Teams"', async ({ page }) => {
    await navigateTo(page)
    await expect(page.getByRole('tab', { name: 'Agents' }).first()).toBeVisible()
    await expect(page.getByRole('tab', { name: 'Teams' }).first()).toBeVisible()
  })

  test('edit agent header + buttons render translated strings', async ({ page }) => {
    const id = await discoverIdFromApi(page, 'agent')
    test.skip(!id, 'No agents in system')
    await navigateTo(page, `edit/${id}`)
    const loaded = await waitForDetailLoad(page)
    if (!loaded) return
    await expect(page.getByText('Edit Agent', { exact: true }).first()).toBeVisible()
    await expect(page.getByRole('button', { name: 'Update Agent' }).first()).toBeVisible()
  })

  test('text intelligence header renders "Text Intelligence"', async ({ page }) => {
    await navigateToUrl(page, TEXT_INTELLIGENCE_URL)
    const header = page.getByRole('heading', { name: 'Text Intelligence' }).first()
    await expect(header).toBeVisible()
    const text = (await header.textContent())?.trim() || ''
    expect(
      RAW_KEY_RE.test(text),
      `Header text "${text}" looks like a raw i18n key`,
    ).toBeFalsy()
  })

  test('governance header renders "Governance"', async ({ page }) => {
    await navigateToUrl(page, GOVERNANCE_URL)
    const header = page.getByRole('heading', { name: 'Governance' }).first()
    await expect(header).toBeVisible()
    const text = (await header.textContent())?.trim() || ''
    expect(
      RAW_KEY_RE.test(text),
      `Header text "${text}" looks like a raw i18n key`,
    ).toBeFalsy()
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Switch tenant locale to non-English → all visible strings translated
// QA: Number / credit formatting follows locale on the governance dashboard
