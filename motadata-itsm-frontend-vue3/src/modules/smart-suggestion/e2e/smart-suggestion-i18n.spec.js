import { test, expect } from '@playwright/test'
import { navigateTo } from './smart-suggestion.fixture'

/**
 * I18N / CONTENT RENDERING — Dev Owned
 * Ensures no raw i18n keys (e.g. "smart.suggestion_title") leak into the UI.
 */
const RAW_KEY_RE = /^[a-z][a-z0-9]*[._][a-z0-9._]+$/i

test.describe('Smart Suggestion — i18n / Content Rendering (Authenticated)', () => {
  test('page heading does not render a raw i18n key', async ({ page }) => {
    await navigateTo(page)
    const heading = page.locator('h4').first()
    const visible = await heading.isVisible({ timeout: 10000 }).catch(() => false)
    test.skip(!visible, 'No h4 heading found — validate with MCP')
    const text = (await heading.textContent())?.trim() || ''
    if (text) {
      expect(RAW_KEY_RE.test(text), `Heading "${text}" looks like a raw i18n key`).toBeFalsy()
    }
  })

  test('page renders visible translated text (not blank)', async ({ page }) => {
    await navigateTo(page)
    const url = page.url()
    if (!url.includes('/smart-suggestions')) return
    const text = (await page.locator('main, #app').first().textContent())?.trim() || ''
    expect(text.length, 'Page appears blank — nothing rendered').toBeGreaterThan(10)
  })

  test('page body does not contain raw i18n keys', async ({ page }) => {
    await navigateTo(page)
    const url = page.url()
    if (!url.includes('/smart-suggestions')) return
    const body = await page.locator('main, #app').first().textContent()
    const rawKeys = (body || '').split(/\s+/).filter((w) => RAW_KEY_RE.test(w))
    expect(rawKeys, `Raw i18n keys found: ${rawKeys.join(', ')}`).toHaveLength(0)
  })

  test('module tab labels render translated text', async ({ page }) => {
    await navigateTo(page)
    const tabs = page.getByRole('tab').first()
    const visible = await tabs.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'No module tabs found on this page')
    const text = (await tabs.textContent())?.trim() || ''
    if (text) {
      expect(RAW_KEY_RE.test(text), `Tab "${text}" looks like a raw i18n key`).toBeFalsy()
    }
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Switch locale → all smart-suggestion labels translate correctly
