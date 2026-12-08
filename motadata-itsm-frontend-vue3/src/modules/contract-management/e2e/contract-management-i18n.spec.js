import { test, expect } from '@playwright/test'
import { navigateTo, CONTRACT_TYPES_URL } from './contract-management.fixture.js'

test.describe('Contract Management — i18n / Content Rendering', () => {
  test('contract types page renders translated content — no raw key leaks', async ({ page }) => {
    await navigateTo(page, CONTRACT_TYPES_URL)
    const bodyText = await page.locator('body').innerText()
    expect(bodyText).not.toMatch(/\bcontract_type\b/)
    expect(bodyText).not.toMatch(/\bcontract_management\b/)
  })

  test('page headings contain meaningful text (not raw i18n keys)', async ({ page }) => {
    await navigateTo(page, CONTRACT_TYPES_URL)
    const headings = page.locator('h1, h2, h3, h4, h5')
    const count = await headings.count()
    expect(count).toBeGreaterThan(0)
    const firstHeading = await headings.first().innerText()
    expect(firstHeading.trim().length).toBeGreaterThan(2)
    expect(firstHeading).not.toMatch(/^\w+\.\w+$/)
  })

  test('no untranslated dot-notation keys visible on page', async ({ page }) => {
    await navigateTo(page, CONTRACT_TYPES_URL)
    const text = await page.locator('#app').innerText()
    const rawKeyPattern = /\b[a-z]+_[a-z]+\.[a-z]+_[a-z]+\b/
    expect(rawKeyPattern.test(text)).toBe(false)
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Switch language → verify contract type labels update correctly
