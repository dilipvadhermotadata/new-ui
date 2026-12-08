import { test, expect } from '@playwright/test'
import { navigateTo } from './digital-signature.fixture'

/**
 * i18n / CONTENT RENDERING — Dev Owned
 * Verifies translated strings render — no raw translation keys leak.
 * Raw key pattern: lowercase letters with dots/underscores (e.g. digital_signature.provider)
 */
const RAW_KEY_RE = /^[a-z][a-z0-9]*[._][a-z0-9._]+$/

test.describe('Digital Signature — i18n (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
  })

  test('page heading renders translated text, not raw key', async ({ page }) => {
    const heading = page.locator('h4').filter({ hasText: /Digital Signature/i }).first()
    await expect(heading).toBeVisible()
    const text = (await heading.textContent())?.trim() || ''
    expect(RAW_KEY_RE.test(text)).toBe(false)
    expect(text.length).toBeGreaterThan(2)
  })

  test('"Signature Provider" tab renders translated text', async ({ page }) => {
    const tab = page.getByRole('tab', { name: /Signature Provider/i }).first()
    await expect(tab).toBeVisible()
    const text = (await tab.textContent())?.trim() || ''
    expect(RAW_KEY_RE.test(text)).toBe(false)
  })

  test('"Signature Templates" tab label renders translated text', async ({ page }) => {
    // Tab may be hidden if user lacks template.manage permission — skip gracefully
    const tab = page.getByRole('tab', { name: /Signature Templates/i }).first()
    const visible = await tab.isVisible({ timeout: 3000 }).catch(() => false)
    test.skip(!visible, 'Signature Templates tab not visible — permission not granted')
    const text = (await tab.textContent())?.trim() || ''
    expect(RAW_KEY_RE.test(text)).toBe(false)
  })

  test('"Add Provider" button renders translated text', async ({ page }) => {
    const btn = page.getByRole('button', { name: /Add Provider/i }).first()
    await expect(btn).toBeVisible()
    const text = (await btn.textContent())?.trim() || ''
    expect(RAW_KEY_RE.test(text)).toBe(false)
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Switch UI language → all labels update correctly
// QA: Provider drawer labels translate correctly in alternate locale
