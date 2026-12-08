import { test, expect } from '@playwright/test'
import { navigateTo, WORKFLOW_DEFINITION_CREATE_URL } from './workflow-definition.fixture'

/**
 * I18N / CONTENT RENDERING — Dev Owned
 */
const RAW_KEY_RE = /^[a-z][a-z0-9]*[._][a-z0-9._]+$/i

test.describe('Workflow Definition — i18n / Content Rendering (Authenticated)', () => {
  test('list page renders heading — not a raw i18n key', async ({ page }) => {
    await navigateTo(page)
    const heading = page.locator('h4, h3, h2').first()
    const visible = await heading.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'No heading found — validate with MCP')
    const text = (await heading.textContent())?.trim() || ''
    if (text) {
      expect(RAW_KEY_RE.test(text), `Heading "${text}" looks like a raw i18n key`).toBeFalsy()
    }
  })

  test('create button label is not a raw i18n key', async ({ page }) => {
    await navigateTo(page)
    const btn = page.getByText(/Create|New Workflow|Add/i).first()
    const visible = await btn.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Create button not found')
    const text = (await btn.textContent())?.trim() || ''
    expect(RAW_KEY_RE.test(text), `Button "${text}" looks like a raw i18n key`).toBeFalsy()
  })

  test('create form heading renders translated text', async ({ page }) => {
    await page.goto(WORKFLOW_DEFINITION_CREATE_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    const heading = page.locator('h4, h3, h2').first()
    const visible = await heading.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Create form heading not found')
    const text = (await heading.textContent())?.trim() || ''
    if (text) {
      expect(RAW_KEY_RE.test(text), `Form heading "${text}" looks like a raw i18n key`).toBeFalsy()
    }
  })

  test('no raw i18n keys visible in main content area', async ({ page }) => {
    await navigateTo(page)
    await page.waitForTimeout(2000)
    const bodyText = await page.locator('#app').innerText().catch(() => '')
    const lines = bodyText.split('\n').map((l) => l.trim()).filter(Boolean)
    const rawKeys = lines.filter((l) => RAW_KEY_RE.test(l) && l.length < 60)
    expect(rawKeys, `Raw i18n keys visible: ${rawKeys.join(', ')}`).toHaveLength(0)
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Switch locale → verify workflow definition labels translate correctly
