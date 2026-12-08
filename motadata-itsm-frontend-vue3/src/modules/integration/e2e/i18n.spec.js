import { test, expect } from '@playwright/test'
import { navigateTo } from './fixture'

/**
 * I18N / CONTENT RENDERING — Dev Owned
 */
const RAW_KEY_RE = /^[a-z][a-z0-9]*[._][a-z0-9._]+$/i

test.describe('Integration — i18n / Content Rendering (Authenticated)', () => {
  test('tab labels render translated text — not raw i18n keys', async ({ page }) => {
    await navigateTo(page)
    const tabs = await page.getByRole('tab').all()
    for (const tab of tabs.slice(0, 3)) {
      const label = (await tab.textContent())?.trim() || ''
      if (label) {
        expect(RAW_KEY_RE.test(label), `Tab "${label}" looks like a raw i18n key`).toBeFalsy()
      }
    }
  })

  test('"REST Integration" tab label is not a raw key', async ({ page }) => {
    await navigateTo(page)
    const tab = page.getByRole('tab', { name: /REST Integration|rest_integration/i }).first()
    const visible = await tab.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'REST Integration tab not found')
    const text = (await tab.textContent())?.trim() || ''
    expect(RAW_KEY_RE.test(text), `Tab "${text}" looks like a raw i18n key`).toBeFalsy()
  })

  test('"App Integration" tab label is not a raw key', async ({ page }) => {
    await navigateTo(page)
    const tab = page.getByRole('tab', { name: /App Integration|app_integration/i }).first()
    const visible = await tab.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'App Integration tab not found')
    const text = (await tab.textContent())?.trim() || ''
    expect(RAW_KEY_RE.test(text), `Tab "${text}" looks like a raw i18n key`).toBeFalsy()
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Switch locale → integration labels update correctly
