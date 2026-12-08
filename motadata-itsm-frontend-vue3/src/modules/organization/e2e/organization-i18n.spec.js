import { test, expect } from '@playwright/test'
import { navigateTo } from './organization.fixture'

/**
 * I18N / CONTENT RENDERING — Dev Owned
 * Ensures no raw i18n keys (e.g. "organization.department_title") leak into the UI.
 */
const RAW_KEY_RE = /^[a-z][a-z0-9]*[._][a-z0-9._]+$/i

test.describe('Organization — i18n / Content Rendering (Authenticated)', () => {
  test('department page heading does not render a raw i18n key', async ({ page }) => {
    await navigateTo(page, 'department')
    const heading = page.locator('h4').first()
    const visible = await heading.isVisible({ timeout: 10000 }).catch(() => false)
    test.skip(!visible, 'No h4 heading found — validate with MCP')
    const text = (await heading.textContent())?.trim() || ''
    if (text) {
      expect(RAW_KEY_RE.test(text), `Heading "${text}" looks like a raw i18n key`).toBeFalsy()
    }
  })

  test('department page renders translated text (not blank)', async ({ page }) => {
    await navigateTo(page, 'department')
    const text = (await page.locator('main, #app').first().textContent())?.trim() || ''
    expect(text.length, 'Department page appears blank').toBeGreaterThan(10)
  })

  test('department page body has no raw i18n keys', async ({ page }) => {
    await navigateTo(page, 'department')
    const body = await page.locator('main, #app').first().textContent()
    const rawKeys = (body || '').split(/\s+/).filter((w) => RAW_KEY_RE.test(w))
    expect(rawKeys, `Raw i18n keys found: ${rawKeys.join(', ')}`).toHaveLength(0)
  })

  test('navigation sidebar or tab labels render translated strings', async ({ page }) => {
    await navigateTo(page)
    const tabs = page.getByRole('tab').first()
    const menuItems = page.locator('[class*="menu"] [class*="item"], [class*="sidebar"] a').first()
    const tabVisible = await tabs.isVisible({ timeout: 3000 }).catch(() => false)
    const menuVisible = await menuItems.isVisible({ timeout: 3000 }).catch(() => false)
    test.skip(!tabVisible && !menuVisible, 'No nav tabs or sidebar items found')
    const el = tabVisible ? tabs : menuItems
    const text = (await el.textContent())?.trim() || ''
    if (text) {
      expect(RAW_KEY_RE.test(text), `Nav label "${text}" looks like a raw i18n key`).toBeFalsy()
    }
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Switch locale → all organization sub-section labels translate correctly
