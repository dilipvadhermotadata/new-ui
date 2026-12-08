import { test, expect } from '@playwright/test'
import { navigateTo } from './fixture'

/**
 * I18N / CONTENT RENDERING — Dev Owned
 */
const RAW_KEY_RE = /^[a-z][a-z0-9]*[._][a-z0-9._]+$/i

test.describe('Event Notifications — i18n / Content Rendering (Authenticated)', () => {
  test('page renders tab labels — not raw i18n keys', async ({ page }) => {
    await navigateTo(page)
    const tabs = await page.getByRole('tab').all()
    for (const tab of tabs.slice(0, 3)) {
      const label = (await tab.textContent())?.trim() || ''
      if (label) {
        expect(RAW_KEY_RE.test(label), `Tab "${label}" looks like a raw i18n key`).toBeFalsy()
      }
    }
  })

  test('"App Notification" tab label renders correctly', async ({ page }) => {
    await navigateTo(page)
    const tab = page.getByRole('tab', { name: /App Notification|Notification/i }).first()
    const visible = await tab.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'App Notification tab not found')
    const text = (await tab.textContent())?.trim() || ''
    expect(RAW_KEY_RE.test(text), `Tab "${text}" looks like a raw i18n key`).toBeFalsy()
  })

  test('table column headers render translated text, not raw keys', async ({ page }) => {
    await navigateTo(page)
    await page.waitForTimeout(2000)
    const headers = await page.locator('table th').all()
    for (const header of headers.slice(0, 4)) {
      const text = (await header.textContent())?.trim() || ''
      if (text && text.length > 2) {
        expect(RAW_KEY_RE.test(text), `Column "${text}" looks like a raw i18n key`).toBeFalsy()
      }
    }
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Switch locale → event notification labels update correctly
