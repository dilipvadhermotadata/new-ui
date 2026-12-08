import { test, expect } from '@playwright/test'
import { navigateTo } from './fixture'

/**
 * I18N / CONTENT RENDERING — Dev Owned
 */
const RAW_KEY_RE = /^[a-z][a-z0-9]*[._][a-z0-9._]+$/i

test.describe('Category — i18n / Content Rendering (Authenticated)', () => {
  test('page renders "Category" or module heading — not a raw i18n key', async ({ page }) => {
    await navigateTo(page)
    const heading = page.locator('main').filter({ hasText: /Category/i }).first()
    await expect(heading).toBeVisible()
    const text = (await heading.locator('h4, h3, h2').first().textContent())?.trim() || ''
    if (text) {
      expect(RAW_KEY_RE.test(text), `Heading "${text}" looks like a raw i18n key`).toBeFalsy()
    }
  })

  test('module tabs render translated labels, not raw keys', async ({ page }) => {
    await navigateTo(page)
    const tabs = page.getByRole('tab').all()
    const tabList = await tabs
    for (const tab of tabList.slice(0, 3)) {
      const label = (await tab.textContent())?.trim() || ''
      if (label) {
        expect(RAW_KEY_RE.test(label), `Tab "${label}" looks like a raw i18n key`).toBeFalsy()
      }
    }
  })

  test('"Request" module tab label is not a raw i18n key', async ({ page }) => {
    await navigateTo(page)
    const tab = page.getByRole('tab', { name: /Request/i }).first()
    const visible = await tab.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Request tab not visible')
    const text = (await tab.textContent())?.trim() || ''
    expect(RAW_KEY_RE.test(text), `Tab "${text}" looks like a raw i18n key`).toBeFalsy()
  })

  test('page has no raw i18n keys visible in main content area', async ({ page }) => {
    await navigateTo(page)
    const mainText = (await page.locator('main').textContent()) || ''
    const rawKeyPattern = /\b[a-z][a-z0-9]*\.[a-z][a-z0-9_.]+\b/g
    const matches = mainText.match(rawKeyPattern) || []
    const falsePositives = ['e.g.', 'i.e.', 'etc.']
    const realRawKeys = matches.filter((m) => !falsePositives.includes(m) && m.length > 5)
    expect(realRawKeys.slice(0, 3)).toEqual([])
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Switch locale → all labels update correctly
// QA: Category add/edit labels translated in all supported languages
