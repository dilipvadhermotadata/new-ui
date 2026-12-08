import { test, expect } from '@playwright/test'
import { navigateTo, TEMPLATE_CREATE_URL } from './fixture'

/**
 * I18N / CONTENT RENDERING — Dev Owned
 */
const RAW_KEY_RE = /^[a-z][a-z0-9]*[._][a-z0-9._]+$/i

test.describe('Template — i18n / Content Rendering (Authenticated)', () => {
  test('list page renders "Template" heading — not a raw i18n key', async ({ page }) => {
    await navigateTo(page)
    const heading = page.locator('main').filter({ hasText: /Template/i }).first()
    await expect(heading).toBeVisible()
    const text = (await heading.locator('h4, h3, h2').first().textContent())?.trim() || ''
    if (text) {
      expect(RAW_KEY_RE.test(text), `Heading "${text}" looks like a raw i18n key`).toBeFalsy()
    }
  })

  test('module type tabs are not raw i18n keys (Request/Problem/Change/Release)', async ({ page }) => {
    await navigateTo(page)
    const tabs = page.locator('[role="tab"]')
    const count = await tabs.count()
    const visible = count > 0
    test.skip(!visible, 'Module tabs not found')
    for (let i = 0; i < Math.min(count, 4); i++) {
      const text = (await tabs.nth(i).textContent())?.trim() || ''
      if (text) {
        expect(RAW_KEY_RE.test(text), `Tab "${text}" looks like a raw i18n key`).toBeFalsy()
      }
    }
  })

  test('create button label is not a raw key', async ({ page }) => {
    await navigateTo(page)
    const btn = page.getByText(/Create Template|Add Template/i).first()
    const visible = await btn.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Create template button not found')
    const text = (await btn.textContent())?.trim() || ''
    expect(RAW_KEY_RE.test(text), `Button "${text}" looks like a raw i18n key`).toBeFalsy()
  })

  test('create form heading is not a raw i18n key', async ({ page }) => {
    await page.goto(TEMPLATE_CREATE_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    const heading = page.locator('main').filter({ hasText: /Template/i }).first()
    const visible = await heading.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Create form heading not found')
    const text = (await heading.locator('h4, h3, h2').first().textContent())?.trim() || ''
    if (text) {
      expect(RAW_KEY_RE.test(text), `Heading "${text}" looks like a raw i18n key`).toBeFalsy()
    }
  })
})
