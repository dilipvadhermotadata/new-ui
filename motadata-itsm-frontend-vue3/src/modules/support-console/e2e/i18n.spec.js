import { test, expect } from '@playwright/test'
import { navigateTo } from './fixture'

/**
 * I18N / CONTENT RENDERING — Dev Owned
 */
const RAW_KEY_RE = /^[a-z][a-z0-9]*[._][a-z0-9._]+$/i

test.describe('Support Console — i18n / Content Rendering (Authenticated)', () => {
  test('page renders translated heading — not a raw i18n key', async ({ page }) => {
    await navigateTo(page)
    const main = page.locator('main, #app')
    await expect(main).toBeVisible()
    const text = (await main.textContent()) || ''
    const firstLine = text.trim().split('\n').find((l) => l.trim().length > 3) || ''
    if (firstLine) {
      expect(RAW_KEY_RE.test(firstLine.trim()), `Content "${firstLine.trim()}" looks like a raw i18n key`).toBeFalsy()
    }
  })

  test('navigation tab labels are not raw i18n keys', async ({ page }) => {
    await navigateTo(page)
    const tabs = page.locator('[role="tab"]')
    const count = await tabs.count()
    const visible = count > 0
    test.skip(!visible, 'No tabs found')
    for (let i = 0; i < Math.min(count, 5); i++) {
      const text = (await tabs.nth(i).textContent())?.trim() || ''
      if (text && text.length > 2) {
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
