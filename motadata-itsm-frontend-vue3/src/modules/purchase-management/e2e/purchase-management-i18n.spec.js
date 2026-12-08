import { test, expect } from '@playwright/test'
import { navigateTo, GL_CODE_URL, COST_CENTER_URL } from './purchase-management.fixture.js'

test.describe('Purchase Management — i18n / Content Rendering', () => {
  test('GL code page renders translated content — no raw key leaks', async ({ page }) => {
    await navigateTo(page, GL_CODE_URL)
    const bodyText = await page.locator('body').innerText()
    expect(bodyText).not.toMatch(/\bgl_code\b/)
    expect(bodyText).not.toMatch(/\bpurchase_management\b/)
  })

  test('cost center page renders translated content', async ({ page }) => {
    await navigateTo(page, COST_CENTER_URL)
    const bodyText = await page.locator('body').innerText()
    expect(bodyText).not.toMatch(/\bcost_center\b/)
  })

  test('page headings contain meaningful text (not raw i18n keys)', async ({ page }) => {
    await navigateTo(page, GL_CODE_URL)
    const headings = page.locator('h1, h2, h3, h4, h5')
    const count = await headings.count()
    expect(count).toBeGreaterThan(0)
    const firstHeading = await headings.first().innerText()
    expect(firstHeading.trim().length).toBeGreaterThan(2)
    expect(firstHeading).not.toMatch(/^\w+\.\w+$/)
  })

  test('no untranslated dot-notation keys visible on any page', async ({ page }) => {
    await navigateTo(page, GL_CODE_URL)
    const text = await page.locator('#app').innerText()
    const rawKeyPattern = /\b[a-z]+_[a-z]+\.[a-z]+_[a-z]+\b/
    expect(rawKeyPattern.test(text)).toBe(false)
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Switch language → verify purchase management labels update correctly
