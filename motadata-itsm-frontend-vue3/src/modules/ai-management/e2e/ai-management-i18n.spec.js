import { test, expect } from '@playwright/test'
import { navigateTo } from './ai-management.fixture'

/**
 * I18N / CONTENT RENDERING — Dev Owned
 */
const RAW_KEY_RE = /^[a-z][a-z0-9]*[._][a-z0-9._]+$/i

test.describe('AI Management — i18n / Content Rendering (Authenticated)', () => {
  test('page renders "AI" heading — not a raw i18n key', async ({ page }) => {
    await navigateTo(page)
    const heading = page.locator('main').filter({ hasText: /AI/i }).first()
    await expect(heading).toBeVisible()
    const text = (await heading.locator('h4, h3, h2').first().textContent())?.trim() || ''
    if (text) {
      expect(RAW_KEY_RE.test(text), `Heading "${text}" looks like a raw i18n key`).toBeFalsy()
    }
  })

  test('no raw i18n keys visible in main content area', async ({ page }) => {
    await navigateTo(page)
    await page.waitForTimeout(2000)
    const bodyText = await page.locator('main').innerText()
    const lines = bodyText.split('\n').map((l) => l.trim()).filter(Boolean)
    const rawKeys = lines.filter((l) => RAW_KEY_RE.test(l) && l.length < 60)
    expect(rawKeys, `Raw i18n keys visible: ${rawKeys.join(', ')}`).toHaveLength(0)
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Switch locale → verify AI management labels translate correctly
