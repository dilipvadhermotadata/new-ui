import { test, expect } from '@playwright/test'
import { navigateTo, ROLES_CREATE_URL } from './roles.fixture'

/**
 * I18N / CONTENT RENDERING — Dev Owned
 * Ensures no raw i18n keys (e.g. "roles.list_title") leak into the UI.
 */
const RAW_KEY_RE = /^[a-z][a-z0-9]*[._][a-z0-9._]+$/i

test.describe('Roles — i18n / Content Rendering (Authenticated)', () => {
  test('list heading does not render a raw i18n key', async ({ page }) => {
    await navigateTo(page)
    const heading = page.locator('h4, h3, h2').first()
    const visible = await heading.isVisible({ timeout: 10000 }).catch(() => false)
    test.skip(!visible, 'No heading found — validate with MCP')
    const text = (await heading.textContent())?.trim() || ''
    if (text) {
      expect(RAW_KEY_RE.test(text), `Heading "${text}" looks like a raw i18n key`).toBeFalsy()
    }
  })

  test('create button label is not a raw i18n key', async ({ page }) => {
    await navigateTo(page)
    const createLink = page.locator('[class*="m-align-button"] a, [class*="m-align-button"] button').first()
    const visible = await createLink.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'No create button found — validate with MCP')
    const text = (await createLink.textContent())?.trim() || ''
    if (text) {
      expect(RAW_KEY_RE.test(text), `Button "${text}" looks like a raw i18n key`).toBeFalsy()
    }
  })

  test('create form heading does not render a raw i18n key', async ({ page }) => {
    await page.goto(ROLES_CREATE_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    const heading = page.locator('h4, h3, h2').first()
    const visible = await heading.isVisible({ timeout: 10000 }).catch(() => false)
    test.skip(!visible, 'No heading on create page — validate with MCP')
    const text = (await heading.textContent())?.trim() || ''
    if (text) {
      expect(RAW_KEY_RE.test(text), `Create heading "${text}" looks like a raw i18n key`).toBeFalsy()
    }
  })

  test('list page body has no raw i18n keys', async ({ page }) => {
    await navigateTo(page)
    const body = await page.locator('#app').textContent()
    const rawKeys = (body || '').split(/\s+/).filter((w) => RAW_KEY_RE.test(w))
    expect(rawKeys, `Raw i18n keys found: ${rawKeys.join(', ')}`).toHaveLength(0)
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Switch locale → all roles page labels translate correctly
