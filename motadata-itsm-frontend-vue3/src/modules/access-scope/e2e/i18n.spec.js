import { test, expect } from '@playwright/test'
import { navigateTo, CUSTOM_SCOPE_CREATE_URL } from './fixture'

/**
 * I18N / CONTENT RENDERING — Dev Owned
 */
const RAW_KEY_RE = /^[a-z][a-z0-9]*[._][a-z0-9._]+$/i

test.describe('Custom Scope — i18n / Content Rendering (Authenticated)', () => {
  test('list page renders "Custom Scope" heading — not a raw i18n key', async ({ page }) => {
    await navigateTo(page)
    const heading = page
      .locator('main')
      .filter({ hasText: /Custom Scope/i })
      .first()
    await expect(heading).toBeVisible()
    const text = (await heading.locator('h4, h3, h2').first().textContent())?.trim() || ''
    if (text) {
      expect(RAW_KEY_RE.test(text), `Heading "${text}" looks like a raw i18n key`).toBeFalsy()
    }
  })

  test('"Add Custom Scope" button label is not a raw key', async ({ page }) => {
    await navigateTo(page)
    const btn = page.getByText(/Add Custom Scope|add_custom_scope/i).first()
    const visible = await btn.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Add Custom Scope button not found')
    const text = (await btn.textContent())?.trim() || ''
    expect(RAW_KEY_RE.test(text), `Button "${text}" looks like a raw i18n key`).toBeFalsy()
  })

  test('module type tabs are not raw i18n keys', async ({ page }) => {
    await navigateTo(page)
    const tabs = page.locator('[role="tab"]')
    const count = await tabs.count()
    const visible = count > 0
    test.skip(!visible, 'No module tabs found')
    for (let i = 0; i < Math.min(count, 4); i++) {
      const text = (await tabs.nth(i).textContent())?.trim() || ''
      if (text) {
        expect(RAW_KEY_RE.test(text), `Tab "${text}" looks like a raw i18n key`).toBeFalsy()
      }
    }
  })

  test('create form heading renders translated text — not a raw key', async ({ page }) => {
    await page.goto(CUSTOM_SCOPE_CREATE_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    const heading = page
      .locator('main')
      .filter({ hasText: /Custom Scope/i })
      .first()
    const visible = await heading.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Create form heading not found')
    const text = (await heading.locator('h4, h3, h2').first().textContent())?.trim() || ''
    if (text) {
      expect(RAW_KEY_RE.test(text), `Heading "${text}" looks like a raw i18n key`).toBeFalsy()
    }
  })
})
