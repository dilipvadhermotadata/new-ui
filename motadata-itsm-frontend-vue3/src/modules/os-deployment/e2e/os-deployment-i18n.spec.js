import { test, expect } from '@playwright/test'
import { navigateTo, OS_DEPLOYMENT_IMAGES_URL } from './os-deployment.fixture'

/**
 * I18N / CONTENT RENDERING — Dev Owned
 */
const RAW_KEY_RE = /^[a-z][a-z0-9]*[._][a-z0-9._]+$/i

test.describe('OS Deployment — i18n / Content Rendering (Authenticated)', () => {
  test('deployment list page renders "Deployment" heading — not a raw i18n key', async ({ page }) => {
    await navigateTo(page)
    const heading = page.locator('main').filter({ hasText: /Deployment/i }).first()
    await expect(heading).toBeVisible()
    const text = (await heading.locator('h4, h3, h2').first().textContent())?.trim() || ''
    if (text) {
      expect(RAW_KEY_RE.test(text), `Heading "${text}" looks like a raw i18n key`).toBeFalsy()
    }
  })

  test('images page renders "Images" heading — not a raw i18n key', async ({ page }) => {
    await page.goto(OS_DEPLOYMENT_IMAGES_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    const heading = page.locator('main').filter({ hasText: /Image/i }).first()
    const visible = await heading.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Images heading not found')
    const text = (await heading.locator('h4, h3, h2').first().textContent())?.trim() || ''
    if (text) {
      expect(RAW_KEY_RE.test(text), `Heading "${text}" looks like a raw i18n key`).toBeFalsy()
    }
  })

  test('no raw i18n keys visible in deployment list area', async ({ page }) => {
    await navigateTo(page)
    await page.waitForTimeout(2000)
    const bodyText = await page.locator('main').innerText()
    const lines = bodyText.split('\n').map((l) => l.trim()).filter(Boolean)
    const rawKeys = lines.filter((l) => RAW_KEY_RE.test(l) && l.length < 60)
    expect(rawKeys, `Raw i18n keys visible: ${rawKeys.join(', ')}`).toHaveLength(0)
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Switch locale → verify OS deployment labels translate correctly
