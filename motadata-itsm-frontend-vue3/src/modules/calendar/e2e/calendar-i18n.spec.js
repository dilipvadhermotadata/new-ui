import { test, expect } from '@playwright/test'
import { navigateTo, waitForTabs, TAB_CALENDAR, TAB_LEAVE } from './calendar.fixture'

/**
 * CALENDAR — i18n / CONTENT RENDERING (Dev Owned)
 *
 * An SPA must never render raw translation keys to users. The two tab labels
 * are the highest-traffic translated strings on this page:
 *   t('calendar')                  → "Calendar"
 *   t('technician_leave_calendar') → "Technician Leave Calendar"
 * We pin both AND add a negative guard against key-like strings.
 *
 * MCP-UNVALIDATED text — validated by the run.
 */
const RAW_KEY_RE = /[a-z0-9]+([._][a-z0-9]+)+/i

test.describe('Calendar — i18n / Content Rendering (Authenticated)', () => {

  test('both tab labels render translated strings', async ({ page }) => {
    await navigateTo(page)
    await waitForTabs(page)
    // STRONG positive — exact resolved tab labels.
    await expect(page.locator('.ant-tabs-tab', { hasText: TAB_CALENDAR }).first()).toBeVisible()
    await expect(page.locator('.ant-tabs-tab', { hasText: TAB_LEAVE }).first()).toBeVisible()
  })

  test('tab labels are not raw i18n keys', async ({ page }) => {
    await navigateTo(page)
    await waitForTabs(page)
    const tabs = page.locator('.ant-tabs-tab')
    const count = await tabs.count()
    expect(count, 'Expected at least 2 calendar tabs').toBeGreaterThan(1)
    for (let i = 0; i < count; i++) {
      const text = (await tabs.nth(i).textContent())?.trim() || ''
      expect(text.length, 'Tab label is empty').toBeGreaterThan(1)
      expect(RAW_KEY_RE.test(text), `Tab label "${text}" looks like a raw i18n key`).toBeFalsy()
    }
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Switch tenant locale to non-English → tab labels + calendar chrome translated
// QA: FullCalendar weekday/month names follow locale
// QA: RTL languages render with mirrored layout
