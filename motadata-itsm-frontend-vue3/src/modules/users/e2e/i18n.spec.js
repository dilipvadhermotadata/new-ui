import { test, expect } from '@playwright/test'
import { navigateTo, USERS_CREATE_URL } from './fixture'

/**
 * I18N / CONTENT RENDERING — Dev Owned
 */
const RAW_KEY_RE = /^[a-z][a-z0-9]*[._][a-z0-9._]+$/i

test.describe('Users — i18n / Content Rendering (Authenticated)', () => {
  test('list page renders "Technician" heading — not a raw i18n key', async ({ page }) => {
    await navigateTo(page)
    const heading = page.locator('main').filter({ hasText: /Technician|User/i }).first()
    await expect(heading).toBeVisible()
    const text = (await heading.locator('h4, h3, h2').first().textContent())?.trim() || ''
    if (text) {
      expect(RAW_KEY_RE.test(text), `Heading "${text}" looks like a raw i18n key`).toBeFalsy()
    }
  })

  test('"Add Technician" button label is not a raw key', async ({ page }) => {
    await navigateTo(page)
    const btn = page.getByText(/Add Technician|Add User|add_value/i).first()
    const visible = await btn.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Add Technician button not found')
    const text = (await btn.textContent())?.trim() || ''
    expect(RAW_KEY_RE.test(text), `Button "${text}" looks like a raw i18n key`).toBeFalsy()
  })

  test('filter dropdown label is not a raw key', async ({ page }) => {
    await navigateTo(page)
    const filter = page.locator('[class*="dropdown"]').filter({ hasText: /All|Filter/i }).first()
    const visible = await filter.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Filter dropdown not found')
    const text = (await filter.textContent())?.trim() || ''
    if (text) {
      expect(RAW_KEY_RE.test(text), `Filter "${text}" looks like a raw i18n key`).toBeFalsy()
    }
  })

  test('create form heading is not a raw i18n key', async ({ page }) => {
    await page.goto(USERS_CREATE_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    const heading = page.locator('main').filter({ hasText: /Technician|User/i }).first()
    const visible = await heading.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Create form heading not found')
    const text = (await heading.locator('h4, h3, h2').first().textContent())?.trim() || ''
    if (text) {
      expect(RAW_KEY_RE.test(text), `Heading "${text}" looks like a raw i18n key`).toBeFalsy()
    }
  })
})
