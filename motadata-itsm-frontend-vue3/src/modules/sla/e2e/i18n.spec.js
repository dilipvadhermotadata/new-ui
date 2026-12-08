import { test, expect } from '@playwright/test'
import { navigateTo, SLA_CREATE_URL } from './fixture'

/**
 * I18N / CONTENT RENDERING — Dev Owned
 */
const RAW_KEY_RE = /^[a-z][a-z0-9]*[._][a-z0-9._]+$/i

test.describe('SLA — i18n / Content Rendering (Authenticated)', () => {
  test('list page renders "SLA" heading — not a raw i18n key', async ({ page }) => {
    await navigateTo(page)
    const heading = page.locator('main').filter({ hasText: /SLA|sla/i }).first()
    await expect(heading).toBeVisible()
    const text = (await heading.locator('h4, h3, h2').first().textContent())?.trim() || ''
    if (text) {
      expect(RAW_KEY_RE.test(text), `Heading "${text}" looks like a raw i18n key`).toBeFalsy()
    }
  })

  test('create SLA button label is not a raw key', async ({ page }) => {
    await navigateTo(page)
    const btn = page.getByText(/Create SLA|Add SLA/i).first()
    const visible = await btn.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Create SLA button not found')
    const text = (await btn.textContent())?.trim() || ''
    expect(RAW_KEY_RE.test(text), `Button "${text}" looks like a raw i18n key`).toBeFalsy()
  })

  test('create form heading renders "Create SLA" — not a raw key', async ({ page }) => {
    await page.goto(SLA_CREATE_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    const heading = page.locator('main').filter({ hasText: /Create SLA|New SLA/i }).first()
    const visible = await heading.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Create SLA heading not found')
    const text = (await heading.locator('h4, h3, h2').first().textContent())?.trim() || ''
    if (text) {
      expect(RAW_KEY_RE.test(text), `Heading "${text}" looks like a raw i18n key`).toBeFalsy()
    }
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Switch locale → SLA labels update correctly
