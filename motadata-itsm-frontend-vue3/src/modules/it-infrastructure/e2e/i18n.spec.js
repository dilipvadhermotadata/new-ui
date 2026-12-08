import { test, expect } from '@playwright/test'
import { navigateTo, IT_INFRA_LDAP_URL } from './fixture'

/**
 * I18N / CONTENT RENDERING — Dev Owned
 */
const RAW_KEY_RE = /^[a-z][a-z0-9]*[._][a-z0-9._]+$/i

test.describe('IT Infrastructure — i18n / Content Rendering (Authenticated)', () => {
  test('page renders support channel text — not a raw i18n key', async ({ page }) => {
    await navigateTo(page)
    const main = page.locator('main, #app')
    await expect(main).toBeVisible()
    const text = (await main.textContent()) || ''
    const trimmed = text.trim().split('\n')[0].trim()
    if (trimmed) {
      expect(RAW_KEY_RE.test(trimmed), `Content "${trimmed}" looks like a raw i18n key`).toBeFalsy()
    }
  })

  test('LDAP configurations page renders translated label — not a raw key', async ({ page }) => {
    await page.goto(IT_INFRA_LDAP_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    const pageText = await page.locator('main, #app').textContent()
    expect(pageText).not.toMatch(RAW_KEY_RE)
  })

  test('navigation tab labels are not raw i18n keys', async ({ page }) => {
    await navigateTo(page)
    const tabs = page.locator('[role="tab"]')
    const count = await tabs.count()
    const visible = count > 0
    test.skip(!visible, 'No tabs found on page')
    for (let i = 0; i < Math.min(count, 5); i++) {
      const text = (await tabs.nth(i).textContent())?.trim() || ''
      if (text) {
        expect(RAW_KEY_RE.test(text), `Tab "${text}" looks like a raw i18n key`).toBeFalsy()
      }
    }
  })

  test('button labels are not raw i18n keys', async ({ page }) => {
    await navigateTo(page)
    const btns = page.locator('button').filter({ hasText: /.+/ })
    const count = await btns.count()
    for (let i = 0; i < Math.min(count, 5); i++) {
      const text = (await btns.nth(i).textContent())?.trim() || ''
      if (text && text.length > 3) {
        expect(RAW_KEY_RE.test(text), `Button "${text}" looks like a raw i18n key`).toBeFalsy()
      }
    }
  })
})
