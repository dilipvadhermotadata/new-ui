import { test, expect } from '@playwright/test'
import { navigateTo } from './fixture'

/**
 * I18N / CONTENT RENDERING — Dev Owned
 */
const RAW_KEY_RE = /^[a-z][a-z0-9]*[._][a-z0-9._]+$/i

test.describe('Status — i18n / Content Rendering (Authenticated)', () => {
  test('page renders "Status" heading — not a raw i18n key', async ({ page }) => {
    await navigateTo(page)
    const heading = page.locator('main').filter({ hasText: /Status/i }).first()
    await expect(heading).toBeVisible()
    const text = (await heading.locator('h4, h3, h2').first().textContent())?.trim() || ''
    if (text) {
      expect(RAW_KEY_RE.test(text), `Heading "${text}" looks like a raw i18n key`).toBeFalsy()
    }
  })

  test('module tabs render translated labels, not raw keys', async ({ page }) => {
    await navigateTo(page)
    const tabs = await page.getByRole('tab').all()
    for (const tab of tabs.slice(0, 3)) {
      const label = (await tab.textContent())?.trim() || ''
      if (label) {
        expect(RAW_KEY_RE.test(label), `Tab "${label}" looks like a raw i18n key`).toBeFalsy()
      }
    }
  })

  test('"Request" module tab label renders correctly', async ({ page }) => {
    await navigateTo(page)
    const tab = page.getByRole('tab', { name: /Request/i }).first()
    const visible = await tab.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Request tab not visible')
    const text = (await tab.textContent())?.trim() || ''
    expect(RAW_KEY_RE.test(text), `Tab "${text}" looks like a raw i18n key`).toBeFalsy()
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Switch locale → status labels update correctly
