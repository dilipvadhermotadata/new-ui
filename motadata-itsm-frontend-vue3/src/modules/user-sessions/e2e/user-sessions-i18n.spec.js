import { test, expect } from '@playwright/test'
import { navigateToSecurity, openUserSessionsTab, SESSION_COLUMNS } from './user-sessions.fixture'

/**
 * USER SESSIONS — i18n / CONTENT RENDERING (Dev Owned)
 *
 * An SPA must never render raw translation keys to users. We pin the tab label
 * and the sessions-table column headers to their resolved text AND guard against
 * key-like strings (dotted/underscored fragments).
 *
 * Captured live:
 *   - Tab label     = tc('user_sessions')  → "User Sessions"
 *   - Column headers = Name / Email / Logon Name / Login Date / Login IP Address /
 *                      Login Platform / Actions
 */
const RAW_KEY_RE = /[a-z0-9]+([._][a-z0-9]+)+/i

test.describe('User Sessions — i18n / Content Rendering (Authenticated)', () => {
  test('the "User Sessions" tab label renders translated text, not a raw key', async ({ page }) => {
    await navigateToSecurity(page)
    const tab = page.locator('.ant-tabs-tab', { hasText: /^User Sessions$/ }).first()
    await expect(tab).toBeVisible()
    await expect(tab).toContainText(/user sessions/i)
    const text = (await tab.textContent())?.trim() || ''
    expect(RAW_KEY_RE.test(text), `Tab label "${text}" looks like a raw key`).toBeFalsy()
  })

  test('Security tab strip renders translated labels, not raw keys', async ({ page }) => {
    await navigateToSecurity(page)
    const tabs = page.locator('.ant-tabs-tab')
    const count = await tabs.count()
    expect(count, 'Expected several Security tabs').toBeGreaterThan(1)
    for (let i = 0; i < count; i++) {
      const text = (await tabs.nth(i).textContent())?.trim() || ''
      expect(text.length, 'Tab label is empty').toBeGreaterThan(1)
      expect(RAW_KEY_RE.test(text), `Tab "${text}" looks like a raw key`).toBeFalsy()
    }
  })

  test('the sessions table renders translated column headers', async ({ page }) => {
    await navigateToSecurity(page)
    await openUserSessionsTab(page)
    const panel = page.getByRole('tabpanel', { name: /User Sessions/i })
    for (const col of SESSION_COLUMNS) {
      await expect(panel).toContainText(col)
    }
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Switch tenant locale to non-English → tab + column labels translated
// QA: RTL languages render with mirrored layout
