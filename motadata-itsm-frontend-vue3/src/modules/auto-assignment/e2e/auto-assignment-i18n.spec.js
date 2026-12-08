import { test, expect } from '@playwright/test'
import { navigateTo } from './auto-assignment.fixture'

/**
 * i18n / CONTENT RENDERING — Dev Owned
 * Verifies translated strings render — no raw translation keys leak.
 */
const RAW_KEY_RE = /^[a-z][a-z0-9]*[._][a-z0-9._]+$/

test.describe('Auto Assignment — i18n (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
  })

  test('page heading renders translated text, not raw key', async ({ page }) => {
    const heading = page.locator('h4').filter({ hasText: /Auto Assignment/i }).first()
    await expect(heading).toBeVisible()
    const text = (await heading.textContent())?.trim() || ''
    expect(RAW_KEY_RE.test(text)).toBe(false)
    expect(text.length).toBeGreaterThan(2)
  })

  test('"Update" button renders translated text', async ({ page }) => {
    const btn = page.locator('#update-btn').first()
    await expect(btn).toBeVisible()
    const text = (await btn.textContent())?.trim() || ''
    expect(RAW_KEY_RE.test(text)).toBe(false)
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Switch UI language → form labels update correctly
// QA: Strategy option labels translate correctly in alternate locale
