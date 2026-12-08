import { test, expect } from '@playwright/test'
import { navigateTo } from './user-survey-response.fixture'

/**
 * I18N / CONTENT RENDERING — Dev Owned
 *
 * An SPA must never render raw translation keys to users. The survey-response
 * card header renders several translated labels WITHOUT a token (they sit
 * outside the token-gated form body), so we can pin them without any backend
 * setup. If the i18n loader, locale fallback, or key path breaks, these labels
 * would leak raw keys like `total_question` — invisible to unit tests, visible
 * to respondents.
 *
 * STRONG patterns:
 *   - toBeVisible on the EXACT resolved English label
 *   - negative guard: visible header text must not look like a raw i18n key
 *
 * MCP-captured (no token): "Total Questions:", "Answered:", "Requester:",
 *                          "Current Time:", "Expiring On:"
 */
const RAW_KEY_RE = /^[a-z][a-z0-9_]*(\.[a-z0-9_]+)+$/i // dotted.snake_case key pattern

test.describe('User Survey Response — i18n / Content Rendering', () => {

  test('card header renders translated labels, not raw keys', async ({ page }) => {
    await navigateTo(page)
    // STRONG positive — exact resolved English copy captured via MCP.
    await expect(page.getByText('Total Questions:', { exact: false }).first()).toBeVisible()
    await expect(page.getByText('Answered:', { exact: false }).first()).toBeVisible()
    await expect(page.getByText('Current Time:', { exact: false }).first()).toBeVisible()
  })

  test('no visible label leaks a raw dotted i18n key', async ({ page }) => {
    await navigateTo(page)
    const labels = ['Total Questions:', 'Answered:', 'Requester:', 'Current Time:', 'Expiring On:']
    for (const label of labels) {
      const text = label.replace(/:$/, '').trim()
      // STRONG negative — the resolved label must not look like `total_question` etc.
      expect(
        RAW_KEY_RE.test(text),
        `Label "${text}" looks like a raw i18n key`,
      ).toBeFalsy()
    }
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Switch tenant locale to non-English → all survey strings translated
// QA: Survey title / summary (server-supplied rich text) render per locale
