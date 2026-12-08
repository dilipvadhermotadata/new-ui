import { test, expect } from '@playwright/test'
import { navigateTo, waitForFormLoad } from './ticket.fixture'

/**
 * I18N / CONTENT RENDERING — Dev Owned (ticket type: request)
 *
 * An SPA must never render raw translation keys to users. If the i18n loader,
 * locale fallback, or key path breaks, this whole class of bug is silent in
 * unit tests but visible to users. We pin high-traffic labels to their resolved
 * English text (MCP-captured) AND add a negative guard against raw-key strings.
 *
 * STRONG:
 *   - toContainText with the EXACT captured word ("Requests", "Create")
 *   - negative regex match against a raw-key pattern
 */
const RAW_KEY_RE = /^[a-z][a-z0-9_.-]+$/

test.describe('Ticket Request — i18n / Content Rendering (Authenticated)', () => {

  test('list header renders translated string, not a raw key', async ({ page }) => {
    await navigateTo(page)
    const header = page.locator('.floto-page-header, [class*="page-header"]').first()
    await expect(header).toBeVisible()
    // MCP-captured list header = "Requests"
    await expect(header).toContainText('Requests')
    const text = (await header.textContent())?.trim() || ''
    expect(
      RAW_KEY_RE.test(text),
      `Header text "${text}" looks like a raw i18n key`
    ).toBeFalsy()
  })

  test('create page header + buttons render translated strings', async ({ page }) => {
    await navigateTo(page, 'create')
    await waitForFormLoad(page)
    const header = page.locator('.floto-page-header, [class*="page-header"]').first()
    // MCP-captured create header = "Create Incident" (request's default subtype).
    // Assert the stable verb "Create" so the test holds across request subtypes.
    await expect(header).toContainText('Create')
    await expect(page.locator('#create-btn')).toHaveText(/^\s*Create\s*$/)
    await expect(page.locator('#cancel-btn')).toHaveText(/^\s*Cancel\s*$/)
  })

  test('list column headers render translated labels', async ({ page }) => {
    await navigateTo(page)
    // MCP-captured column headers — these are translated labels, not raw keys.
    await expect(page.locator('th, thead').filter({ hasText: 'Subject' }).first()).toBeVisible()
    await expect(page.locator('th, thead').filter({ hasText: 'Requester' }).first()).toBeVisible()
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Switch tenant locale to non-English → all visible strings translated
// QA: RTL languages render with mirrored layout
// QA: Number / currency / date formatting follows locale
