import { test, expect } from '@playwright/test'
import { navigateTo, ASSET_TYPES_URL, SOFTWARE_CATEGORY_URL } from './asset-management.fixture.js'

test.describe('Asset Management — i18n / Content Rendering', () => {
  test('asset types page renders translated content — no raw key leaks', async ({ page }) => {
    await navigateTo(page, ASSET_TYPES_URL)
    const bodyText = await page.locator('body').innerText()
    expect(bodyText).not.toMatch(/\basset_type\b/)
    expect(bodyText).not.toMatch(/\basset_management\b/)
  })

  test('software category page renders translated content', async ({ page }) => {
    await navigateTo(page, SOFTWARE_CATEGORY_URL)
    const bodyText = await page.locator('body').innerText()
    expect(bodyText).not.toMatch(/\bsoftware_category\b/)
  })

  test('page headings contain meaningful text (not raw i18n keys)', async ({ page }) => {
    await navigateTo(page, ASSET_TYPES_URL)
    const headings = page.locator('h1, h2, h3, h4, h5')
    const count = await headings.count()
    expect(count).toBeGreaterThan(0)
    const firstHeading = await headings.first().innerText()
    expect(firstHeading.trim().length).toBeGreaterThan(2)
    expect(firstHeading).not.toMatch(/^\w+\.\w+$/)
  })

  test('no untranslated dot-notation keys visible on asset types page', async ({ page }) => {
    await navigateTo(page, ASSET_TYPES_URL)
    const text = await page.locator('#app').innerText()
    const rawKeyPattern = /\b[a-z]+_[a-z]+\.[a-z]+_[a-z]+\b/
    expect(rawKeyPattern.test(text)).toBe(false)
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Switch language → verify asset management labels update correctly
// QA: Plural translations render correctly (1 asset type vs 2 asset types)
