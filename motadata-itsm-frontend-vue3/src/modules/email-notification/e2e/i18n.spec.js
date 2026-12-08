import { test, expect } from '@playwright/test'
import { navigateTo } from './fixture'

/**
 * I18N / CONTENT RENDERING — Dev Owned
 */
const RAW_KEY_RE = /^[a-z][a-z0-9]*[._][a-z0-9._]+$/i

test.describe('Email Notification — i18n / Content Rendering (Authenticated)', () => {
  test('page renders "Email Notification" heading — not a raw i18n key', async ({ page }) => {
    await navigateTo(page)
    const heading = page.locator('main').filter({ hasText: /Email Notification|Notification/i }).first()
    await expect(heading).toBeVisible()
    const text = (await heading.locator('h4, h3, h2').first().textContent())?.trim() || ''
    if (text) {
      expect(RAW_KEY_RE.test(text), `Heading "${text}" looks like a raw i18n key`).toBeFalsy()
    }
  })

  test('search input placeholder is translated (not a raw key)', async ({ page }) => {
    await navigateTo(page)
    const searchInput = page.locator('#search-box, input[placeholder]').first()
    const visible = await searchInput.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Search input not visible')
    const placeholder = await searchInput.getAttribute('placeholder')
    if (placeholder) {
      expect(RAW_KEY_RE.test(placeholder), `Placeholder "${placeholder}" looks like a raw i18n key`).toBeFalsy()
    }
  })

  test('table column headers render translated text, not raw keys', async ({ page }) => {
    await navigateTo(page)
    await page.waitForTimeout(2000)
    const headers = await page.locator('table th, [class*="column-header"]').all()
    for (const header of headers.slice(0, 4)) {
      const text = (await header.textContent())?.trim() || ''
      if (text && text.length > 2) {
        expect(RAW_KEY_RE.test(text), `Column header "${text}" looks like a raw i18n key`).toBeFalsy()
      }
    }
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Switch locale → email notification labels update correctly
