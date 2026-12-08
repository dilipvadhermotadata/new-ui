import { test, expect } from '@playwright/test'
import { navigateTo } from './import-csv-batch.fixture'

/**
 * I18N / CONTENT RENDERING — Dev Owned
 */
const RAW_KEY_RE = /^[a-z][a-z0-9]*[._][a-z0-9._]+$/i

test.describe('Import CSV Batch — i18n / Content Rendering (Authenticated)', () => {
  test('batch list page renders heading — not a raw i18n key', async ({ page }) => {
    await navigateTo(page, 'request')
    const heading = page.locator('main').filter({ hasText: /Batch|Import|Request/i }).first()
    await expect(heading).toBeVisible()
    const text = (await heading.locator('h4, h3, h2').first().textContent())?.trim() || ''
    if (text) {
      expect(RAW_KEY_RE.test(text), `Heading "${text}" looks like a raw i18n key`).toBeFalsy()
    }
  })

  test('"Import Batch" button label is not a raw i18n key', async ({ page }) => {
    await navigateTo(page, 'request')
    const btn = page.getByText(/Import Batch|Import CSV|Import/i).first()
    const visible = await btn.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Import batch button not found')
    const text = (await btn.textContent())?.trim() || ''
    expect(RAW_KEY_RE.test(text), `Button "${text}" looks like a raw i18n key`).toBeFalsy()
  })

  test('no raw i18n keys visible in main content area', async ({ page }) => {
    await navigateTo(page, 'request')
    await page.waitForTimeout(2000)
    const bodyText = await page.locator('main').innerText()
    const lines = bodyText.split('\n').map((l) => l.trim()).filter(Boolean)
    const rawKeys = lines.filter((l) => RAW_KEY_RE.test(l) && l.length < 60)
    expect(rawKeys, `Raw i18n keys visible: ${rawKeys.join(', ')}`).toHaveLength(0)
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Switch locale → verify import batch labels translate correctly
