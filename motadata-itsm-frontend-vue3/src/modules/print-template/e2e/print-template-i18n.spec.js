import { test, expect } from '@playwright/test'
import {
  navigateTo,
  waitForFormLoad,
  PAGE_HEADER,
  CREATE_TITLE,
  EDIT_TITLE,
  discoverIdFromApi,
} from './print-template.fixture'

/**
 * I18N / CONTENT RENDERING — Dev Owned
 *
 * An SPA must never render raw translation keys to users. If the i18n loader,
 * locale fallback, or key path breaks, this class of bug is silent in unit
 * tests but visible to users. These tests pin high-traffic labels to their
 * resolved English text AND guard against key-like strings.
 *
 * STRONG patterns:
 *   - toContainText with the EXACT MCP-captured English text
 *   - Negative regex match against the raw-key pattern (lowercase_with_dots)
 */
const RAW_KEY_RE = /^[a-z][a-z0-9_.-]+$/

test.describe('Print Template — i18n / Content Rendering (Authenticated)', () => {

  test('list header renders translated string, not a raw key', async ({ page }) => {
    await navigateTo(page)
    const header = page.getByRole('heading', { name: PAGE_HEADER }).first()
    await expect(header).toBeVisible()
    await expect(header).toContainText(PAGE_HEADER)
    const text = (await header.textContent())?.trim() || ''
    expect(
      RAW_KEY_RE.test(text),
      `Header text "${text}" looks like a raw i18n key`,
    ).toBeFalsy()
  })

  test('list column headers render translated strings', async ({ page }) => {
    await navigateTo(page)
    // Columns captured via MCP: Name, Description, Enabled, Default, Actions
    await expect(page.getByRole('cell', { name: 'Name', exact: true }).first()).toBeVisible()
    await expect(page.getByRole('cell', { name: 'Description', exact: true }).first()).toBeVisible()
    await expect(page.getByRole('cell', { name: 'Enabled', exact: true }).first()).toBeVisible()
  })

  test('create page header + buttons render translated strings', async ({ page }) => {
    await navigateTo(page, 'create')
    await waitForFormLoad(page)
    await expect(page.getByText(CREATE_TITLE, { exact: true }).first()).toBeVisible()
    await expect(page.locator('#create-btn')).toHaveText(/^\s*Create\s*$/)
    await expect(page.locator('#cancel-btn')).toHaveText(/^\s*Cancel\s*$/)
    // Primary field label must be the translated string, not a raw key.
    await expect(page.getByText('Template Name', { exact: false }).first()).toBeVisible()
  })

  test('edit page header renders the translated edit title', async ({ page }) => {
    const id = await discoverIdFromApi(page)
    test.skip(!id, 'No records in system')
    await navigateTo(page, `edit/request/${id}`)
    await waitForFormLoad(page)
    await expect(page.getByText(EDIT_TITLE, { exact: true }).first()).toBeVisible()
    await expect(page.locator('#update-btn')).toHaveText(/^\s*Update\s*$/)
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Switch tenant locale to non-English → all visible strings translated
// QA: RTL languages render with mirrored layout
// QA: Pluralisation of "Print Template(s)" follows locale rules
