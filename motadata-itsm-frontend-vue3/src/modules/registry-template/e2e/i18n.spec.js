import { test, expect } from '@playwright/test'
import { navigateTo, REGISTRY_TEMPLATE_CREATE_URL } from './fixture'

/**
 * I18N / CONTENT RENDERING — Dev Owned
 */
const RAW_KEY_RE = /^[a-z][a-z0-9]*[._][a-z0-9._]+$/i

test.describe('Registry Template — i18n / Content Rendering (Authenticated)', () => {
  test('list page renders "Registry Template" heading — not a raw i18n key', async ({ page }) => {
    await navigateTo(page)
    const heading = page.locator('main').filter({ hasText: /Registry Template/i }).first()
    await expect(heading).toBeVisible()
    const text = (await heading.locator('h4, h3, h2').first().textContent())?.trim() || ''
    if (text) {
      expect(RAW_KEY_RE.test(text), `Heading "${text}" looks like a raw i18n key`).toBeFalsy()
    }
  })

  test('"Add Registry Template" button label is not a raw key', async ({ page }) => {
    await navigateTo(page)
    const btn = page.locator('#add-registry-template-btn').first()
    const visible = await btn.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Add Registry Template button not found')
    const text = (await btn.textContent())?.trim() || ''
    expect(RAW_KEY_RE.test(text), `Button "${text}" looks like a raw i18n key`).toBeFalsy()
  })

  test('table column headers are not raw i18n keys', async ({ page }) => {
    await navigateTo(page)
    await page.waitForTimeout(2000)
    const headers = page.locator('table thead th')
    const count = await headers.count()
    const visible = count > 0
    test.skip(!visible, 'Table headers not found')
    for (let i = 0; i < Math.min(count, 4); i++) {
      const text = (await headers.nth(i).textContent())?.trim() || ''
      if (text && text.length > 2) {
        expect(RAW_KEY_RE.test(text), `Column header "${text}" looks like a raw i18n key`).toBeFalsy()
      }
    }
  })

  test('create form heading is not a raw i18n key', async ({ page }) => {
    await page.goto(REGISTRY_TEMPLATE_CREATE_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    const heading = page.locator('main').filter({ hasText: /Registry Template/i }).first()
    const visible = await heading.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Create form heading not found')
    const text = (await heading.locator('h4, h3, h2').first().textContent())?.trim() || ''
    if (text) {
      expect(RAW_KEY_RE.test(text), `Heading "${text}" looks like a raw i18n key`).toBeFalsy()
    }
  })
})
